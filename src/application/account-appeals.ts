import { ApplicationError } from './errors';

export interface AccountAppealRequest {
  appealToken: string;
  subject: string;
  message: string;
}

export type AccountStatusError =
  | { code: 'ACCOUNT_INACTIVE'; email: string; codeSent: boolean }
  | {
      code: 'ACCOUNT_BLOCKED';
      email: string;
      fullName?: string;
      appealToken: string;
      appealTtlMinutes: number;
    };

export type AccountAppealStatus = 'NEW' | 'READ' | 'RESOLVED';
export interface AccountAppeal {
  appealId: string;
  userId: string;
  email: string;
  fullName: string | null;
  subject: string;
  message: string;
  status: AccountAppealStatus;
  createdAt: string;
  readAt: string | null;
  resolvedAt: string | null;
  reply: string | null;
  repliedAt: string | null;
  repliedBy: string | null;
  accountStatus: 'ACTIVE' | 'INACTIVE' | 'PENDING' | 'BLOCKED' | null;
}

export function accountStatusFrom(error: unknown): AccountStatusError | null {
  if (!(error instanceof ApplicationError) || error.statusCode !== 403) return null;
  const data = error.details;
  if (!data || typeof data !== 'object' || !('email' in data) || typeof data.email !== 'string')
    return null;
  if (error.code === 'ACCOUNT_INACTIVE') {
    return {
      code: error.code,
      email: data.email,
      codeSent: !('codeSent' in data) || data.codeSent !== false,
    };
  }
  if (
    error.code === 'ACCOUNT_BLOCKED' &&
    'appealToken' in data &&
    typeof data.appealToken === 'string' &&
    data.appealToken
  ) {
    const ttl = 'appealTtlMinutes' in data ? Number(data.appealTtlMinutes) : 30;
    return {
      code: error.code,
      email: data.email,
      appealToken: data.appealToken,
      fullName: 'fullName' in data && typeof data.fullName === 'string' ? data.fullName : undefined,
      appealTtlMinutes: Number.isFinite(ttl) && ttl > 0 ? ttl : 30,
    };
  }
  return null;
}

export function blockedStatusFromQuery(
  params: Record<string, string | string[] | undefined>,
): AccountStatusError | null {
  if (params.account === 'inactive' && typeof params.email === 'string' && params.email)
    return { code: 'ACCOUNT_INACTIVE', email: params.email, codeSent: params.codeSent === 'true' };
  if (
    params.account !== 'blocked' ||
    typeof params.email !== 'string' ||
    !params.email ||
    typeof params.appealToken !== 'string' ||
    !params.appealToken
  )
    return null;
  return {
    code: 'ACCOUNT_BLOCKED',
    email: params.email,
    appealToken: params.appealToken,
    fullName: typeof params.fullName === 'string' ? params.fullName : undefined,
    appealTtlMinutes: 30,
  };
}
