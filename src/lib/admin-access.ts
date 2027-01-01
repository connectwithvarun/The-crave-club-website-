import type { AppRole } from "@/types/database";

const team: AppRole[] = ["owner", "manager", "staff"];
const editors: AppRole[] = ["owner", "manager"];
const owner: AppRole[] = ["owner"];

const access = new Map<string, AppRole[]>([
  ["/admin", team],
  ["/admin/activity", editors],
  ["/admin/analytics", editors],
  ["/admin/backup", owner],
  ["/admin/media", editors],
  ["/admin/menu", team],
  ["/admin/menu/addons", editors],
  ["/admin/menu/categories", editors],
  ["/admin/menu/combos", editors],
  ["/admin/menu/items", team],
  ["/admin/offers", editors],
  ["/admin/ordering", editors],
  ["/admin/pdf-menu", editors],
  ["/admin/reviews", editors],
  ["/admin/settings", owner],
  ["/admin/users", owner],
  ["/admin/website", editors],
  ["/admin/website/homepage", editors],
]);

export function canAccessAdminPage(roles: AppRole[], path: string) {
  const allowed = access.get(path);
  return roles.some(role => allowed?.includes(role));
}

export function canManageMenu(roles: AppRole[]) {
  return roles.some(role => editors.includes(role));
}
