import type {
  AuthRepository,
  AccountAppealRequest,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  User,
  VerificationRequest,
} from '@/application';
import { environment } from '../config/environment';
import type { HttpClient } from '../http/http-client';

const AUTH_PATH = '/auth-service/api/v1/auth';

export class HttpAuthRepository implements AuthRepository {
  constructor(private readonly http: HttpClient) {}

  submitAccountAppeal(request: AccountAppealRequest): Promise<void> {
    return this.http.post<void>(`${AUTH_PATH}/account-appeals`, request);
  }

  login(request: LoginRequest): Promise<User> {
    return this.http.post<User>(`${AUTH_PATH}/login`, request);
  }

  register(request: RegisterRequest): Promise<User> {
    return this.http.post<User>(`${AUTH_PATH}/register`, request);
  }

  verify(request: VerificationRequest): Promise<void> {
    return this.http.post<void>(`${AUTH_PATH}/verify`, request);
  }

  forgotPassword(request: ForgotPasswordRequest): Promise<void> {
    return this.http.put<void>(`${AUTH_PATH}/forgot-password`, request);
  }

  resendVerificationCode(email: string): Promise<void> {
    return this.http.post<void>(`${AUTH_PATH}/resend?email=${encodeURIComponent(email)}`, null);
  }

  async refresh(): Promise<User> {
    try {
      return await this.http.get<User>(`${AUTH_PATH}/refresh`);
    } catch (error) {
      await this.http.clearSessionCookies();
      throw error;
    }
  }

  getCurrentUser(): Promise<User> {
    return this.http.get<User>(`${AUTH_PATH}/me`);
  }

  async logout(): Promise<void> {
    try {
      await this.http.post<void>(`${AUTH_PATH}/logout`, {});
    } finally {
      await this.http.clearSessionCookies();
    }
  }

  async getPublicKey(): Promise<string> {
    const response = await this.http.get<{ publicKey: string }>(`${AUTH_PATH}/public-key`);
    return response.publicKey;
  }

  getGoogleLoginUrl(): string | null {
    const {
      keycloakUrl,
      keycloakRealm,
      keycloakClientId,
      backendCallbackUrl,
      frontendCallbackUrl,
    } = environment;
    if (!keycloakUrl || !keycloakRealm || !keycloakClientId || !backendCallbackUrl) return null;
    const params = new URLSearchParams({
      client_id: keycloakClientId,
      response_type: 'code',
      redirect_uri: backendCallbackUrl,
      state: frontendCallbackUrl,
      scope: 'openid',
      kc_idp_hint: 'google',
    });
    return `${keycloakUrl}/realms/${encodeURIComponent(keycloakRealm)}/protocol/openid-connect/auth?${params.toString()}`;
  }

  getGoogleCallbackUrl(): string | null {
    return environment.frontendCallbackUrl || null;
  }
}
