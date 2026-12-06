"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  Calculator,
  CalendarDays,
  FileBarChart,
  ChevronUp,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  MapPin,
  ListTodo,
  Umbrella,
  UserRound,
  UsersRound,
  ScrollText,
  CalendarRange,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { sidebarData } from "@/mock/sidebarData";
import type { SidebarRouteId } from "@/types/navigationType";
import { logoutAdmin } from "@/actions/auth.actions";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar";

const routeDetails = {
  dashboard: {
    label: "Tableau de bord",
    href: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  attendance: {
    label: "Présences",
    href: "/admin/dashboard/attendance",
    icon: ClipboardCheck,
  },
  employees: {
    label: "Employés",
    href: "/admin/dashboard/employees",
    icon: UsersRound,
  },
  sites: {
    label: "Sites de travail",
    href: "/admin/dashboard/sites",
    icon: MapPin,
  },
  schedules: {
    label: "Horaires",
    href: "/admin/dashboard/schedules",
    icon: CalendarDays,
  },
  departments: {
    label: "Départements",
    href: "/admin/dashboard/departments",
    icon: Building2,
  },
  scheduleTemplates: {
    label: "Modèles d’horaires",
    href: "/admin/dashboard/schedule-templates",
    icon: CalendarDays,
  },
  payroll: {
    label: "Paie estimative",
    href: "/admin/dashboard/payroll",
    icon: Calculator,
  },
  hrHistory: {
    label: "Historique RH",
    href: "/admin/dashboard/hr-history",
    icon: ScrollText,
  },
  hrCalendar: {
    label: "Calendrier RH",
    href: "/admin/dashboard/hr-calendar",
    icon: CalendarRange,
  },
  hrRequests: {
    label: "Demandes RH",
    href: "/admin/dashboard/hr-requests",
    icon: UsersRound,
  },
  notifications: {
    label: "Notifications",
    href: "/admin/dashboard/notifications",
    icon: Bell,
  },
  leaves: {
    label: "Congés et absences",
    href: "/admin/dashboard/leaves",
    icon: Umbrella,
  },
  reports: {
    label: "Rapports",
    href: "/admin/dashboard/reports",
    icon: FileBarChart,
  },
  missions: {
    label: "Missions et messages",
    href: "/admin/dashboard/missions",
    icon: ListTodo,
  },
} satisfies Record<
  SidebarRouteId,
  { label: string; href: string; icon: LucideIcon }
>;

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, status } = useAppSelector((state) => state.auth);
  const isHr = user?.role === "hr";
  const hrRoutes: SidebarRouteId[] = ["dashboard", "employees", "departments", "schedules", "scheduleTemplates", "payroll", "leaves", "hrRequests", "hrHistory", "hrCalendar"];
  const displayName =
    [user?.name, user?.last_name].filter(Boolean).join(" ") ||
    "Administrateur";
  const initials =
    `${user?.name?.trim().charAt(0) ?? ""}${user?.last_name?.trim().charAt(0) ?? ""}`.toUpperCase() ||
    "AD";
  const isLoggingOut = status === "loggingOut";

  async function handleLogout() {
    const result = await dispatch(logoutAdmin());

    if (logoutAdmin.fulfilled.match(result)) {
      toast.success("Déconnexion réussie.");
    }

    router.replace("/login");
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-3">
        <Link
          href="/admin/dashboard"
          className="flex items-center gap-3 overflow-hidden rounded-lg p-2"
          aria-label="Présence, tableau de bord"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <ClipboardCheck className="size-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="block truncate text-sm font-semibold">Présence</span>
            <span className="block truncate text-xs text-muted-foreground">
              {isHr ? "Ressources humaines" : "Administration"}
            </span>
          </span>
        </Link>
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent className="px-2 py-3">
        {sidebarData.groups.map((group) => (
          <SidebarGroup key={group.id} className="p-0">
            <SidebarGroupLabel className="px-3">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {group.routeIds.filter((routeId) => !isHr || hrRoutes.includes(routeId)).map((routeId) => {
                  const route = routeDetails[routeId];
                  const Icon = route.icon;
                  const isActive =
                    pathname === route.href ||
                    (routeId !== "dashboard" &&
                      pathname.startsWith(`${route.href}/`));

                  return (
                    <SidebarMenuItem key={routeId}>
                      <SidebarMenuButton
                        render={<Link href={route.href} />}
                        isActive={isActive}
                        tooltip={route.label}
                      >
                        <Icon aria-hidden="true" />
                        <span>{route.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-3">
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={isHr ? "Ouvrir le menu du compte RH" : "Ouvrir le menu du compte administrateur"}
            className="flex w-full items-center gap-3 rounded-lg p-2 text-left outline-none transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:justify-center"
          >
            <Avatar className="bg-sidebar-primary text-sidebar-primary-foreground">
              <AvatarFallback className="bg-sidebar-primary font-semibold text-sidebar-primary-foreground">
                {initials}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
              <span className="block truncate text-sm font-medium">
                {displayName}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {user?.email ?? (isHr ? "Compte RH" : "Compte admin")}
              </span>
            </span>
            <ChevronUp
              className="size-4 text-muted-foreground group-data-[collapsible=icon]:hidden"
              aria-hidden="true"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Mon compte</DropdownMenuLabel>
              <DropdownMenuItem
                render={<Link href="/admin/dashboard/profile" />}
              >
                <UserRound aria-hidden="true" />
                Consulter le profil
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              disabled={isLoggingOut}
              variant="destructive"
            >
              <LogOut aria-hidden="true" />
              {isLoggingOut ? "Déconnexion…" : "Déconnexion"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
