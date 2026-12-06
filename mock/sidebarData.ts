import type { SidebarNavigationConfig } from "@/types/navigationType";

export const sidebarData: SidebarNavigationConfig = {
  groups: [
    {
      id: "main",
      label: "Navigation principale",
      routeIds: [
        "dashboard",
        "attendance",
        "employees",
        "departments",
        "sites",
        "schedules",
        "scheduleTemplates",
        "payroll",
        "hrHistory",
        "hrCalendar",
        "hrRequests",
        "notifications",
        "leaves",
        "reports",
        "missions",
      ],
    },
  ],
};
