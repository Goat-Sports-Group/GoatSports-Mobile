import type {
  CreateUserRequest,
  PageQuery,
  PageResult,
  UpdateUserRequest,
  User,
  UserRepository,
} from '@/application';
import { environment } from '../config/environment';
import type { HttpClient } from '../http/http-client';

const ADMIN_USERS_PATH = '/auth-service/api/v1/admin/users';

export class HttpUserRepository implements UserRepository {
  constructor(private readonly http: HttpClient) {}
  async getDeletionBlockers(): Promise<string[]> {
    const data = await this.http.get<{ blockers: string[] }>(
      '/auth-service/api/v1/users/me/deletion',
    );
    return data.blockers;
  }
  sendDeletionCode(): Promise<void> {
    return this.http.post('/auth-service/api/v1/users/me/deletion/code', null);
  }
  async requestDeletion(code: string): Promise<string> {
    const data = await this.http.post<{ purgeAt: string }>(
      '/auth-service/api/v1/users/me/deletion',
      { code },
    );
    return data.purgeAt;
  }
  changeStatus(id: string, status: 'ACTIVE' | 'BLOCKED') {
    return this.http.put<void>(`${ADMIN_USERS_PATH}/${encodeURIComponent(id)}/status`, { status });
  }

  getUsers(query: PageQuery): Promise<PageResult<User>> {
    return this.http.get<PageResult<User>>(ADMIN_USERS_PATH, { ...query, page: query.page + 1 });
  }

  getUserById(userId: string): Promise<User> {
    return this.http.get<User>(`/auth-service/api/v1/users/${userId}`);
  }

  createUser(request: CreateUserRequest): Promise<User> {
    return this.http.post<User>(ADMIN_USERS_PATH, request);
  }

  updateUser(userId: string, request: UpdateUserRequest): Promise<User> {
    return this.http.put<User>(`/auth-service/api/v1/users/${userId}`, request);
  }

  assignRole(userId: string, roleId: string): Promise<User> {
    return this.http.put<User>(`${ADMIN_USERS_PATH}/role`, { userId, roleId });
  }

  updatePassword(userId: string, newPassword: string, confirmPassword: string): Promise<void> {
    return this.http.put<void>(`${ADMIN_USERS_PATH}/${userId}/password`, {
      newPassword,
      confirmPassword,
    });
  }

  verifyUser(userId: string, verified: boolean): Promise<void> {
    return this.http.put<void>(`${ADMIN_USERS_PATH}/${userId}/verify`, undefined, { verified });
  }

  updateAvatar(userId: string, objectKey: string): Promise<void> {
    return this.http.put<void>(`/auth-service/api/v1/users/${userId}/avatar`, undefined, {
      tempKey: objectKey,
    });
  }

  getAvatarUrl(avatarKey: string): string {
    return `${environment.apiUrl}/storage-service/api/v1/files/download?key=${encodeURIComponent(avatarKey)}`;
  }
}
