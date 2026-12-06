"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays,
  CalendarRange,
  Bell,
  ChevronUp,
  ClipboardCheck,
  Clock3,
  ListTodo,
  LogOut,
  Mail,
  Banknote,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { logoutAdmin } from "@/actions/auth.actions";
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
  useSidebar,
} from "@/components/ui/sidebar";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";

const sections = [
  { href: "/employee/dashboard", label: "Accueil", icon: ClipboardCheck },
  { href: "/employee/dashboard/tasks", label: "Ma journée", icon: ListTodo },
  { href: "/employee/dashboard/agenda", label: "Mon agenda", icon: CalendarRange },
  { href: "/employee/dashboard/messages", label: "Messages privés", icon: Mail },
  { href: "/employee/dashboard/notifications", label: "Notifications", icon: Bell },
  { href: "/employee/dashboard/payroll", label: "Ma paie", icon: Banknote },
  { href: "/employee/dashboard/hr-requests", label: "Mes demandes RH", icon: UserRound },
  { href: "/employee/dashboard/attendance", label: "Mes pointages", icon: Clock3 },
  { href: "/employee/dashboard/leaves", label: "Congés et absences", icon: CalendarDays },
  { href: "/employee/dashboard/profile", label: "Mon compte", icon: UserRound },
] as const;

export function EmployeeSidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const { setOpenMobile } = useSidebar();
  const { user, status } = useAppSelector((state) => state.auth);
  const displayName =
    [user?.name, user?.last_name].filter(Boolean).join(" ") || "Employé";
  const initials =
    `${user?.name?.trim().charAt(0) ?? ""}${user?.last_name?.trim().charAt(0) ?? ""}`.toUpperCase() ||
    "EM";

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
          href="/employee/dashboard"
          className="flex items-center gap-3 overflow-hidden rounded-lg p-2"
          aria-label="Présence, espace employé"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <ClipboardCheck className="size-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="block truncate text-sm font-semibold">Présence</span>
            <span className="block truncate text-xs text-muted-foreground">
              Espace employé
            </span>
          </span>
        </Link>
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent className="px-2 py-3">
        <SidebarGroup className="p-0">
          <SidebarGroupLabel className="px-3">Mon espace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {sections.map(({ href, label, icon: Icon }) => (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton
                    render={<Link href={href} />}
                    isActive={pathname === href}
                    tooltip={label}
                    onClick={() => setOpenMobile(false)}
                  >
                    <Icon aria-hidden="true" />
                    <span>{label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-3">
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Ouvrir le menu du compte employé"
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
                {user?.email ?? "Compte employé"}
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
                onClick={() => {
                  router.push("/employee/dashboard/profile");
                  setOpenMobile(false);
                }}
              >
                <UserRound aria-hidden="true" />
                Sécurité du compte
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              disabled={status === "loggingOut"}
              variant="destructive"
            >
              <LogOut aria-hidden="true" />
              {status === "loggingOut" ? "Déconnexion…" : "Déconnexion"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
