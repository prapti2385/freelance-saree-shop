import type { Role } from './types';

export const ALL_ROLES: Role[] = ['OWNER', 'INVENTORY_MANAGER', 'SALES_STAFF'];
export const MANAGER_ROLES: Role[] = ['OWNER', 'INVENTORY_MANAGER'];
export const SALES_ROLES: Role[] = ['OWNER', 'SALES_STAFF'];

export function roleHome(role: Role): string {
  if (role === 'OWNER') return '/admin';
  if (role === 'INVENTORY_MANAGER') return '/admin/inventory';
  return '/admin/sales';
}

export const canManageInventory = (role: Role) => role === 'OWNER' || role === 'INVENTORY_MANAGER';
export const canManageStock = (role: Role) => role === 'OWNER' || role === 'INVENTORY_MANAGER';
export const canViewReports = (role: Role) => role === 'OWNER';
export const canSell = (role: Role) => role === 'OWNER' || role === 'SALES_STAFF';
export const canManageStaff = (role: Role) => role === 'OWNER';

/** Frontend route guard. The API enforces the same rules on every endpoint. */
export function routeAllowed(pathname: string, role: Role): boolean {
  if (pathname === '/admin' || pathname === '/admin/') return role === 'OWNER';

  if (pathname.startsWith('/admin/inventory/tags')) return canManageInventory(role);
  if (pathname.startsWith('/admin/inventory/new')) return canManageInventory(role);
  if (/^\/admin\/inventory\/[^/]+\/edit/.test(pathname)) return canManageInventory(role);
  if (pathname.startsWith('/admin/inventory')) return true; // read-only for sales staff

  if (pathname.startsWith('/admin/stock')) return canManageStock(role);
  if (pathname.startsWith('/admin/sales')) return canSell(role);
  if (pathname.startsWith('/admin/reports')) return canViewReports(role);
  if (pathname.startsWith('/admin/staff')) return canManageStaff(role);
  if (pathname.startsWith('/admin/settings')) return canManageStaff(role);
  return false;
}
