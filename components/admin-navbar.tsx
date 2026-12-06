"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import { BirthdayCelebration } from "@/components/birthday-celebration";

import { useAppSelector } from "@/hooks/redux";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { SidebarTrigger } from "@/components/ui/sidebar";

const pageTitles: Record<string, string> = {
  "/admin/dashboard": "Tableau de bord",
  "/admin/dashboard/attendance": "Présences",
  "/admin/dashboard/employees": "Employés",
  "/admin/dashboard/employees/new": "Nouvel employé",
  "/admin/dashboard/sites": "Sites",
  "/admin/dashboard/schedules": "Horaires",
  "/admin/dashboard/schedule-templates": "Modèles d’horaires",
  "/admin/dashboard/departments": "Départements",
  "/admin/dashboard/payroll": "Paie estimative",
  "/admin/dashboard/hr-history": "Historique RH",
  "/admin/dashboard/hr-calendar": "Calendrier RH",
  "/admin/dashboard/hr-requests": "Demandes RH",
  "/admin/dashboard/notifications": "Notifications",
  "/admin/dashboard/leaves": "Congés et absences",
  "/admin/dashboard/reports": "Rapports",
  "/admin/dashboard/profile": "Profil et paramètres",
};

export function AdminNavbar() {
  const pathname = usePathname();
  const pageTitle =
    pageTitles[pathname] ??
    (pathname.startsWith("/admin/dashboard/employees/") &&
    pathname.endsWith("/edit")
      ? "Modifier un employé"
      : "Administration");
  const user = useAppSelector((state) => state.auth.user);
  const isHr = user?.role === "hr";
  const displayName =
    [user?.name, user?.last_name].filter(Boolean).join(" ") ||
    "Administrateur";
  const initials =
    `${user?.name?.trim().charAt(0) ?? ""}${user?.last_name?.trim().charAt(0) ?? ""}`.toUpperCase() ||
    "AD";

  return (
    <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center gap-4 border-b bg-background/95 px-4 backdrop-blur md:px-6">
      <SidebarTrigger aria-label="Ouvrir ou réduire le menu" />
      <span className="h-6 w-px shrink-0 bg-border" aria-hidden="true" />

      <div className="min-w-0">
        <p className="truncate text-xs text-muted-foreground">
          {isHr ? "Espace Ressources humaines" : "Gestion des présences"}
        </p>
        <h1 className="truncate text-sm font-semibold">{pageTitle}</h1>
      </div>

      <nav
        aria-label={isHr ? "Actions RH" : "Actions administrateur"}
        className="ml-auto flex items-center gap-2"
      >
        <BirthdayCelebration birthDate={user?.birth_date} />
        {!isHr && <Link
          href="/admin/dashboard/notifications"
          aria-label="Consulter les notifications"
          className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Bell className="size-4" aria-hidden="true" />
        </Link>}
        <Link
          href="/admin/dashboard/profile"
          aria-label={isHr ? "Consulter le profil RH" : "Consulter le profil administrateur"}
          className="flex items-center gap-2 rounded-lg p-1.5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Avatar className="bg-primary text-primary-foreground">
            <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
          <span className="hidden text-sm font-medium sm:inline">
            {displayName}
          </span>
        </Link>
      </nav>
    </header>
  );
}
