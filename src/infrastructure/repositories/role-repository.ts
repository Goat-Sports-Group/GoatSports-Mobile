import type {
  PageQuery,
  PageResult,
  Permission,
  PermissionRepository,
  Role,
  RoleCreateRequest,
  RoleRepository,
  RoleUpdateRequest,
} from '@/application';
import type { HttpClient } from '../http/http-client';

const ROLES_PATH = '/auth-service/api/v1/admin/roles';
const PERMISSIONS_PATH = '/auth-service/api/v1/admin/permissions';

export class HttpRoleRepository implements RoleRepository {
  constructor(private readonly http: HttpClient) {}

  getRoles(query: PageQuery): Promise<PageResult<Role>> {
    return this.http.get<PageResult<Role>>(ROLES_PATH, { ...query, page: query.page + 1 });
  }

  getRoleById(roleId: string): Promise<Role> {
    return this.http.get<Role>(`${ROLES_PATH}/${roleId}`);
  }

  createRole(request: RoleCreateRequest): Promise<Role> {
    return this.http.post<Role>(ROLES_PATH, request);
  }

  updateRole(request: RoleUpdateRequest): Promise<Role> {
    return this.http.put<Role>(ROLES_PATH, request);
  }

  deleteRole(roleId: string): Promise<void> {
    return this.http.delete<void>(`${ROLES_PATH}/${roleId}`);
  }

  setRoleActive(roleId: string, active: boolean): Promise<Role> {
    return this.http.put<Role>(`${ROLES_PATH}/${roleId}/${active ? 'activate' : 'deactivate'}`, {});
  }
}

export class HttpPermissionRepository implements PermissionRepository {
  constructor(private readonly http: HttpClient) {}

  getPermissions(query: PageQuery): Promise<PageResult<Permission>> {
    return this.http.get<PageResult<Permission>>(PERMISSIONS_PATH, {
      ...query,
      page: query.page + 1,
    });
  }

  create(request: Pick<Permission, 'name' | 'apiPath' | 'method' | 'module'>) {
    return this.http.post<Permission>(PERMISSIONS_PATH, request);
  }
  update(request: Permission) {
    return this.http.put<Permission>(PERMISSIONS_PATH, request);
  }
  delete(id: string) {
    return this.http.delete<void>(`${PERMISSIONS_PATH}/${id}`);
  }
}
