import type { Permission, Role } from '@/domain';
import type { PageResult, RoleCreateRequest, RoleUpdateRequest } from '../dto';
import { ApplicationError } from '../errors';
import type { PermissionRepository, RoleRepository } from '../ports';

function searchFilter(search: string, fields: string[]): string | undefined {
  const value = search.trim().replace(/'/g, "\\'");
  if (!value) return undefined;
  return fields.map((field) => `${field} ~~ '*${value}*'`).join(' or ');
}

export class RoleUseCases {
  constructor(
    private readonly roles: RoleRepository,
    private readonly permissions: PermissionRepository,
  ) {}

  async getRoles(page: number, size: number, search = ''): Promise<PageResult<Role>> {
    if (page === 0 && size >= 1000) {
      const first = await this.roles.getRoles({
        page: 0,
        size: 100,
        filter: searchFilter(search, ['name', 'description']),
      });
      const result = [...first.result];
      for (let next = 1; next < first.meta.pages; next++) {
        const response = await this.roles.getRoles({
          page: next,
          size: 100,
          filter: searchFilter(search, ['name', 'description']),
        });
        result.push(...response.result);
      }
      return { ...first, result };
    }
    return this.roles.getRoles({
      page,
      size,
      filter: searchFilter(search, ['name', 'description']),
    });
  }

  getRoleById(roleId: string): Promise<Role> {
    return this.roles.getRoleById(roleId);
  }

  async getPermissions(search = ''): Promise<PageResult<Permission>> {
    const query = {
      page: 0,
      size: 100,
      filter: searchFilter(search, ['name', 'apiPath', 'method', 'module']),
    };
    const first = await this.permissions.getPermissions(query);
    const result = [...first.result];
    for (let page = 1; page < first.meta.pages; page++) {
      const response = await this.permissions.getPermissions({ ...query, page });
      result.push(...response.result);
    }
    return { ...first, result };
  }

  getPermissionPage(page: number, search = '') {
    return this.permissions.getPermissions({
      page,
      size: 20,
      filter: searchFilter(search, ['name', 'apiPath', 'method', 'module']),
    });
  }

  savePermission(
    draft: Pick<Permission, 'name' | 'apiPath' | 'method' | 'module'>,
    original?: Permission,
  ) {
    const payload = {
      name: draft.name.trim(),
      apiPath: draft.apiPath.trim(),
      method: draft.method,
      module: draft.module.trim(),
    };
    if (!payload.name || !payload.apiPath.startsWith('/') || !payload.module)
      throw new ApplicationError('Điền tên, module và đường dẫn API bắt đầu bằng /.');
    return original
      ? this.permissions.update({ ...original, ...payload })
      : this.permissions.create(payload);
  }

  deletePermission(id: string) {
    return this.permissions.delete(id);
  }

  createRole(request: RoleCreateRequest): Promise<Role> {
    const payload = {
      name: request.name.trim(),
      description: request.description?.trim(),
    };
    if (!payload.name) throw new ApplicationError('Tên vai trò không được để trống.');
    return this.roles.createRole(payload);
  }

  updateRole(role: Role, changes: Partial<RoleUpdateRequest>): Promise<Role> {
    const payload: RoleUpdateRequest = {
      roleId: role.roleId,
      name: (changes.name ?? role.name).trim(),
      description: (changes.description ?? role.description)?.trim(),
      active: changes.active ?? role.active,
      permissionIds:
        changes.permissionIds ??
        role.permissions?.map((permission) => permission.permissionId) ??
        [],
    };
    if (!payload.name) throw new ApplicationError('Tên vai trò không được để trống.');
    return this.roles.updateRole(payload);
  }

  setRoleActive(roleId: string, active: boolean): Promise<Role> {
    return this.roles.setRoleActive(roleId, active);
  }

  deleteRole(roleId: string): Promise<void> {
    return this.roles.deleteRole(roleId);
  }
}
