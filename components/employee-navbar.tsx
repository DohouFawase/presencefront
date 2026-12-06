"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardCheck } from "lucide-react";
import { BirthdayCelebration } from "@/components/birthday-celebration";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useAppSelector } from "@/hooks/redux";

export function EmployeeNavbar() {
  const pathname = usePathname();
  const user = useAppSelector((state) => state.auth.user);
  const pageTitle: Record<string, string> = {
    "/employee/dashboard": "Tableau de bord",
    "/employee/dashboard/tasks": "Ma journée",
    "/employee/dashboard/agenda": "Mon agenda",
    "/employee/dashboard/notifications": "Notifications",
    "/employee/dashboard/payroll": "Ma paie",
    "/employee/dashboard/hr-requests": "Mes demandes RH",
    "/employee/dashboard/attendance": "Mes pointages",
    "/employee/dashboard/leaves": "Congés et absences",
    "/employee/dashboard/profile": "Mon compte",
  };
  const displayName =
    [user?.name, user?.last_name].filter(Boolean).join(" ") || "Employé";
  const initials =
    `${user?.name?.trim().charAt(0) ?? ""}${user?.last_name?.trim().charAt(0) ?? ""}`.toUpperCase() ||
    "EM";

  return (
    <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center gap-4 border-b bg-background/95 px-4 backdrop-blur md:px-6">
      <SidebarTrigger aria-label="Ouvrir ou réduire le menu employé" />
      <span className="h-6 w-px shrink-0 bg-border" aria-hidden="true" />

      <div className="min-w-0">
        <p className="truncate text-xs text-muted-foreground">
          Gestion des présences
        </p>
        <h1 className="truncate text-sm font-semibold">
          {pageTitle[pathname] ?? "Espace employé"}
        </h1>
      </div>

      <nav aria-label="Actions employé" className="ml-auto flex items-center gap-2">
        <BirthdayCelebration birthDate={user?.birth_date} />
        <Link
          href="/"
          aria-label="Accéder au pointage"
          className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ClipboardCheck className="size-4" aria-hidden="true" />
        </Link>
        <div className="flex items-center gap-2 rounded-lg p-1.5">
          <Avatar className="bg-primary text-primary-foreground">
            <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-48 truncate text-sm font-medium sm:inline">
            {displayName}
          </span>
        </div>
      </nav>
    </header>
  );
}
