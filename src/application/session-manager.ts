import type { User } from '@/domain';
import type { AuthUseCases } from './use-cases/auth-use-cases';
import { ApplicationError } from './errors';

export interface SessionState {
  ready: boolean;
  user: User | null;
  logoutReason?: string;
}

type SessionListener = (state: SessionState) => void;

export class SessionManager {
  private state: SessionState = { ready: false, user: null };
  private listeners = new Set<SessionListener>();
  private bootPromise: Promise<void> | null = null;
  private generation = 0;
  private logoutPromise: Promise<void> | null = null;

  constructor(private readonly auth: AuthUseCases) {}

  get snapshot(): SessionState {
    return this.state;
  }

  subscribe(listener: SessionListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  boot(): Promise<void> {
    if (this.bootPromise) return this.bootPromise;
    this.bootPromise = this.restoreSession();
    return this.bootPromise;
  }

  async reload(): Promise<void> {
    const generation = this.generation;
    const user = await this.auth.getCurrentUser();
    if (generation === this.generation) this.setState({ ready: true, user });
  }

  async login(username: string, password: string): Promise<User> {
    if (this.logoutPromise) await this.logoutPromise;
    const generation = ++this.generation;
    const loggedIn = await this.auth.login({ username, password });
    // Effective permissions are returned by /auth/me, not the login payload.
    const user = await this.auth.getCurrentUser().catch((error) => {
      if (error instanceof ApplicationError && [401, 403].includes(error.statusCode ?? 0))
        throw error;
      return loggedIn;
    });
    if (loggedIn.accountRestored) user.accountRestored = true;
    if (generation !== this.generation) throw new Error('Phiên đăng nhập đã bị thu hồi.');
    this.setState({ ready: true, user });
    return user;
  }

  logout(reason?: string): Promise<void> {
    if (this.logoutPromise) return this.logoutPromise;
    ++this.generation;
    this.logoutPromise = this.auth.logout().finally(() => {
      this.setState({ ready: true, user: null, logoutReason: reason });
      this.logoutPromise = null;
    });
    return this.logoutPromise;
  }

  private async restoreSession(): Promise<void> {
    const generation = this.generation;
    try {
      let user: User;
      try {
        user = await this.auth.getCurrentUser();
      } catch (error) {
        if (
          error instanceof ApplicationError &&
          [
            'SESSION_REPLACED',
            'ACCOUNT_BLOCKED',
            'ACCOUNT_DELETION_PENDING',
            'ACCOUNT_INACTIVE',
          ].includes(error.code ?? '')
        )
          throw error;
        const refreshed = await this.auth.refresh();
        user = await this.auth.getCurrentUser().catch(() => refreshed);
      }
      if (generation === this.generation) this.setState({ ready: true, user });
    } catch {
      if (generation === this.generation) this.setState({ ready: true, user: null });
    }
  }

  private setState(state: SessionState): void {
    this.state = state;
    this.listeners.forEach((listener) => listener(state));
  }
}
