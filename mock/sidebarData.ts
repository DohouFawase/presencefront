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
        "sites",
        "schedules",
        "notifications",
        "leaves",
        "reports",
        "missions",
      ],
    },
  ],
};
