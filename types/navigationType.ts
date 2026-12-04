export type SidebarRouteId =
  | "dashboard"
  | "attendance"
  | "employees"
  | "sites"
  | "schedules"
  | "notifications"
  | "leaves"
  | "reports"
  | "missions";

export interface SidebarNavigationGroup {
  id: string;
  label: string;
  routeIds: SidebarRouteId[];
}

export interface SidebarNavigationConfig {
  groups: SidebarNavigationGroup[];
}
