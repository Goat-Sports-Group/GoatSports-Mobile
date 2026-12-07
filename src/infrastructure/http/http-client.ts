import { ApplicationError } from '@/application';
import { environment } from '../config/environment';
import { NativeSessionCookieStore } from './native-session-cookie-store';

interface BaseResponse<T> {
  data: T;
  statusCode?: number | null;
  message?: unknown;
  error?: string | null;
}

interface RequestOptions extends RequestInit {
  skipRefresh?: boolean;
  rawText?: boolean;
  rawBytes?: boolean;
}

function querySuffix(params?: object): string {
  const query = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    if (Array.isArray(value)) value.forEach((item) => query.append(key, String(item)));
    else query.set(key, String(value));
  });
  const value = query.toString();
  return value ? `?${value}` : '';
}

function isBaseResponse<T>(value: unknown): value is BaseResponse<T> {
  return typeof value === 'object' && value !== null && 'data' in value;
}

function normalizeMessage(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value;
  if (Array.isArray(value)) return value.filter((item) => typeof item === 'string').join(', ');
  if (value && typeof value === 'object') {
    const values = Object.values(value).filter((item) => typeof item === 'string');
    if (values.length) return values.join(', ');
  }
  return null;
}

export class HttpClient {
  private refreshHandler: (() => Promise<unknown>) | null = null;
  private refreshPromise: Promise<unknown> | null = null;
  private unauthorizedHandler: ((reason: string) => void) | null = null;
  private readonly sessionCookies = new NativeSessionCookieStore();

  setRefreshHandler(handler: () => Promise<unknown>): void {
    this.refreshHandler = handler;
  }

  setUnauthorizedHandler(handler: (reason: string) => void): void {
    this.unauthorizedHandler = handler;
  }

  clearSessionCookies(): Promise<void> {
    return this.sessionCookies.clear();
  }

  async get<T>(path: string, params?: object): Promise<T> {
    return this.request<T>(`${path}${querySuffix(params)}`);
  }

  post<T>(path: string, body?: unknown, headers?: Record<string, string>): Promise<T> {
    const init = this.jsonInit('POST', body);
    return this.request<T>(path, {
      ...init,
      headers: { ...init.headers, ...headers },
    });
  }

  getBytes(path: string, params?: object): Promise<Uint8Array> {
    return this.request<Uint8Array>(`${path}${querySuffix(params)}`, {
      rawBytes: true,
    });
  }

  put<T>(path: string, body?: unknown, params?: Record<string, string | boolean>): Promise<T> {
    const query = new URLSearchParams();
    Object.entries(params ?? {}).forEach(([key, value]) => query.set(key, String(value)));
    const queryString = query.toString();
    const suffix = queryString ? `?${queryString}` : '';
    return this.request<T>(`${path}${suffix}`, this.jsonInit('PUT', body));
  }

  patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, this.jsonInit('PATCH', body));
  }

  async getPublic<T>(path: string, params?: object): Promise<T> {
    const url = `${environment.apiUrl}${path}${querySuffix(params)}`;
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'GET',
        credentials: 'omit',
        headers: { Accept: 'application/json' },
      });
    } catch (error) {
      if (__DEV__) console.warn('[Public API network error]', url, error);
      throw error;
    }
    if (!response.ok) {
      if (__DEV__)
        console.warn(
          '[Public API HTTP error]',
          response.status,
          url,
          await response
            .clone()
            .text()
            .catch(() => ''),
        );
      throw await this.toApplicationError(response);
    }
    const text = await response.text();
    if (!text) return undefined as T;
    const payload = JSON.parse(text) as BaseResponse<T> | T;
    return isBaseResponse<T>(payload) ? payload.data : payload;
  }

  delete<T>(path: string, params?: Record<string, string>): Promise<T> {
    const query = new URLSearchParams(params);
    const queryString = query.toString();
    const suffix = queryString ? `?${queryString}` : '';
    return this.request<T>(`${path}${suffix}`, { method: 'DELETE' });
  }

  getText(path: string, params?: Record<string, string>): Promise<string> {
    const query = new URLSearchParams(params);
    return this.request<string>(`${path}?${query.toString()}`, {
      rawText: true,
    });
  }

  async putAsset(uploadUrl: string, uri: string, contentType: string): Promise<void> {
    const localResponse = await fetch(uri);
    const blob = await localResponse.blob();
    const response = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: blob,
    });
    if (!response.ok)
      throw new ApplicationError('Không thể tải ảnh lên kho lưu trữ.', response.status);
  }

  private async request<T>(
    path: string,
    options: RequestOptions = {},
    hasRetried = false,
  ): Promise<T> {
    const { skipRefresh, rawText, rawBytes, ...init } = options;
    const nativeCookie = await this.sessionCookies.getRequestHeader();
    const response = await fetch(`${environment.apiUrl}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(nativeCookie ? { Cookie: nativeCookie } : {}),
        ...init.headers,
      },
    });
    await this.sessionCookies.capture(response.headers);

    const isPublicAuthRequest =
      /\/auth\/(login|register|verify|forgot-password|resend|refresh|logout|account-appeals)(?:\?|$)/.test(
        path,
      );
    const failure = response.ok ? null : await this.toApplicationError(response);
    if (
      response.status === 401 &&
      !isPublicAuthRequest &&
      [
        'ACCOUNT_BLOCKED',
        'ACCOUNT_DELETION_PENDING',
        'ACCOUNT_INACTIVE',
        'SESSION_REPLACED',
      ].includes(failure?.code ?? '')
    ) {
      this.unauthorizedHandler?.(failure!.code!);
      throw failure;
    }
    if (
      response.status === 401 &&
      !skipRefresh &&
      !isPublicAuthRequest &&
      !hasRetried &&
      this.refreshHandler
    ) {
      if (!this.refreshPromise) {
        this.refreshPromise = this.refreshHandler().finally(() => {
          this.refreshPromise = null;
        });
      }
      try {
        await this.refreshPromise;
      } catch (error) {
        this.unauthorizedHandler?.('SESSION_EXPIRED');
        throw error;
      }
      return this.request<T>(path, options, true);
    }

    if (failure) {
      if (response.status === 401 && !isPublicAuthRequest)
        this.unauthorizedHandler?.('SESSION_EXPIRED');
      throw failure;
    }
    if (rawBytes) return new Uint8Array(await response.arrayBuffer()) as T;
    if (rawText) return (await response.text()) as T;
    if (response.status === 204) return undefined as T;

    const text = await response.text();
    if (!text) return undefined as T;
    const payload = JSON.parse(text) as BaseResponse<T> | T;
    return isBaseResponse<T>(payload) ? payload.data : payload;
  }

  private jsonInit(method: string, body?: unknown): RequestInit {
    return {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    };
  }

  private async toApplicationError(response: Response): Promise<ApplicationError> {
    let message = `Yêu cầu thất bại (${response.status}).`;
    let code: string | undefined;
    let details: unknown;
    const text = await response.text().catch(() => '');
    try {
      const payload = JSON.parse(text);
      message = normalizeMessage(payload?.message) ?? normalizeMessage(payload?.error) ?? message;
      code =
        typeof payload?.error === 'string'
          ? payload.error
          : typeof payload?.code === 'string'
            ? payload.code
            : undefined;
      details = payload?.data;
    } catch {
      if (text.trim()) message = text;
    }
    return new ApplicationError(message, response.status, code, details);
  }
}
