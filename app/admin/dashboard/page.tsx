"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, CalendarCheck, MapPin, UsersRound } from "lucide-react";

import { AdminEmptyTableRow } from "@/components/admin-empty-table-row";
import { AdminTableStateRow } from "@/components/admin-table-state-row";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { getQueryErrorMessage } from "@/lib/query-error";
import { useAppSelector } from "@/hooks/redux";
import { Button } from "@/components/ui/button";
import {
  useGetAdminAttendancesQuery,
  useGetEmployeesQuery,
  useGetNotificationsQuery,
  useGetWorkSitesQuery,
} from "@/services/admin-api";

function localDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatTime(value: string | null) {
  if (!value) {
    return "—";
  }

  return new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function AdminDashboardPage() {
  const user = useAppSelector((state) => state.auth.user);
  const [activityDate, setActivityDate] = useState("");
  const [activityEmployee, setActivityEmployee] = useState("");
  const [activitySite, setActivitySite] = useState("");
  const employees = useGetEmployeesQuery(1);
  const sites = useGetWorkSitesQuery(1);
  const attendance = useGetAdminAttendancesQuery({
    page: 1,
    ...(activityDate ? { date: activityDate } : {}),
    ...(activityEmployee ? { user_id: activityEmployee } : {}),
    ...(activitySite ? { work_site_id: activitySite } : {}),
  }, { skip: user?.role === "hr" });
  const todayAttendance = useGetAdminAttendancesQuery({
    page: 1,
    date: localDateString(new Date()),
  }, { skip: user?.role === "hr" });
  const notifications = useGetNotificationsQuery({ page: 1 }, {
    pollingInterval: 30_000,
    skip: user?.role === "hr",
  });
  if (user?.role === "hr") {
    return <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6"><div className="w-full space-y-6"><header><h1 className="text-2xl font-bold tracking-tight">Espace Ressources humaines</h1><p className="mt-1 text-muted-foreground">Gérez les dossiers du personnel, les congés, les horaires et la paie estimative.</p></header><section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[{ title: "Employés", description: "Dossiers et comptes du personnel", href: "/admin/dashboard/employees" }, { title: "Départements", description: "Organisation des équipes", href: "/admin/dashboard/departments" }, { title: "Congés et absences", description: "Demandes à examiner", href: "/admin/dashboard/leaves" }, { title: "Horaires", description: "Plannings individuels et modèles", href: "/admin/dashboard/schedules" }, { title: "Paie estimative", description: "Salaires mensuels fixes", href: "/admin/dashboard/payroll" }].map((item) => <Card key={item.href}><CardHeader><CardTitle>{item.title}</CardTitle><CardDescription>{item.description}</CardDescription></CardHeader><CardContent><Button render={<Link href={item.href} />}>Ouvrir</Button></CardContent></Card>)}</section></div></main>;
  }
  const metrics = [
    {
      title: "Employés",
      icon: UsersRound,
      query: employees,
      value: employees.data?.meta.total,
      error: employees.error,
    },
    {
      title: "Présences du jour",
      icon: CalendarCheck,
      query: todayAttendance,
      value: todayAttendance.data?.meta.total,
      error: todayAttendance.error,
    },
    {
      title: "Sites de travail",
      icon: MapPin,
      query: sites,
      value: sites.data?.meta.total,
      error: sites.error,
    },
    {
      title: "Notifications",
      icon: Bell,
      query: notifications,
      value: notifications.data?.meta.total,
      error: notifications.error,
    },
  ];
  const attendanceError = attendance.error
    ? getQueryErrorMessage(
        attendance.error,
        "Impossible de charger les présences récentes.",
      )
    : undefined;

  return (
    <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6">
      <div className="w-full space-y-6">
        <header>
          <h2 className="text-2xl font-bold tracking-tight">Tableau de bord</h2>
          <p className="mt-1 text-muted-foreground">
            Vue d’ensemble de l’espace de gestion des présences.
          </p>
        </header>

        <section
          aria-label="Indicateurs de l’administration"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {metrics.map(({ title, icon: Icon, query, value, error }) => (
            <Card key={title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardDescription>{title}</CardDescription>
                <Icon
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold">
                  {error
                    ? "!"
                    : query.isLoading
                      ? "…"
                      : (value ?? 0).toLocaleString("fr-FR")}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {error
                    ? getQueryErrorMessage(error, "Erreur de chargement.")
                    : title === "Employés"
                      ? "Comptes enregistrés"
                      : title === "Notifications"
                        ? "Temps réel et actualisation de secours"
                        : "Données synchronisées avec l’API"}
                </p>
              </CardContent>
            </Card>
          ))}
        </section>

        <Card>
          <CardHeader className="border-b">
            <CardTitle>Activité récente</CardTitle>
            <CardDescription>
              Derniers pointages enregistrés dans l’espace.
            </CardDescription>
            <div className="grid gap-3 pt-3 sm:grid-cols-3">
              <label className="grid gap-1.5 text-sm font-medium">Date
                <Input type="date" aria-label="Filtrer l’activité par date" value={activityDate} onChange={(event) => setActivityDate(event.target.value)} />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">Employé
                <select value={activityEmployee} onChange={(event) => setActivityEmployee(event.target.value)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="">Tous les employés</option>{employees.data?.data.map((employee) => <option key={employee.uuid} value={employee.uuid}>{employee.name} {employee.last_name}</option>)}</select>
              </label>
              <label className="grid gap-1.5 text-sm font-medium">Site
                <select value={activitySite} onChange={(event) => setActivitySite(event.target.value)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="">Tous les sites</option>{sites.data?.data.map((site) => <option key={site.uuid} value={site.uuid}>{site.name}</option>)}</select>
              </label>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table className="min-w-180">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Employé</TableHead>
                  <TableHead>Site</TableHead>
                  <TableHead>Arrivée</TableHead>
                  <TableHead>Départ</TableHead>
                  <TableHead className="pr-5">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attendanceError ? (
                  <AdminTableStateRow colSpan={5} error={attendanceError} />
                ) : attendance.isLoading ? (
                  <AdminTableStateRow colSpan={5} loading />
                ) : attendance.data?.data.length ? (
                  attendance.data.data.map((record) => (
                    <TableRow key={record.uuid}>
                      <TableCell className="pl-5 font-medium">
                        {record.user
                          ? `${record.user.name} ${record.user.last_name ?? ""}`.trim()
                          : "Employé indisponible"}
                      </TableCell>
                      <TableCell>
                        {record.work_site?.name ?? "Site indisponible"}
                      </TableCell>
                      <TableCell>{formatTime(record.checked_in_at)}</TableCell>
                      <TableCell>{formatTime(record.checked_out_at)}</TableCell>
                      <TableCell className="pr-5">
                        {new Intl.DateTimeFormat("fr-FR", {
                          dateStyle: "medium",
                        }).format(new Date(`${record.attendance_date}T00:00:00`))}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <AdminEmptyTableRow
                    colSpan={5}
                    icon={CalendarCheck}
                    title="Aucune activité récente"
                    description="Les pointages apparaîtront ici lorsque les données seront disponibles."
                  />
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
