export type SidebarRouteId =
  | "dashboard"
  | "attendance"
  | "employees"
  | "sites"
  | "schedules"
  | "notifications"
  | "leaves"
  | "reports"
  | "missions"
  | "departments"
  | "scheduleTemplates"
  | "payroll"
  | "hrHistory"
  | "hrCalendar"
  | "hrRequests";

export interface SidebarNavigationGroup {
  id: string;
  label: string;
  routeIds: SidebarRouteId[];
}

export interface SidebarNavigationConfig {
  groups: SidebarNavigationGroup[];
}
