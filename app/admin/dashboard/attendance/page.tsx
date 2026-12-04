"use client";

import { useMemo, useState } from "react";
import { ClipboardCheck } from "lucide-react";

import { AdminEmptyTableRow } from "@/components/admin-empty-table-row";
import { AdminPagination } from "@/components/admin-pagination";
import { AdminTableStateRow } from "@/components/admin-table-state-row";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getQueryErrorMessage } from "@/lib/query-error";
import { useGetAdminAttendancesQuery, useGetEmployeesQuery, useGetWorkSitesQuery } from "@/services/admin-api";

function formatTime(value: string | null) {
  if (!value) {
    return "—";
  }

  return new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
  }).format(new Date(`${value}T00:00:00`));
}

export default function AttendancePage() {
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [siteId, setSiteId] = useState("");
  const employees = useGetEmployeesQuery(1).data?.data ?? [];
  const sites = useGetWorkSitesQuery(1).data?.data ?? [];
  const filters = useMemo(
    () => ({
      page,
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
      ...(employeeId ? { user_id: employeeId } : {}),
      ...(siteId ? { work_site_id: siteId } : {}),
    }),
    [employeeId, from, page, siteId, to],
  );
  const { data: attendancePage, isLoading, error } =
    useGetAdminAttendancesQuery(filters);
  const errorMessage = error
    ? getQueryErrorMessage(error, "Impossible de charger les présences.")
    : undefined;

  function changeFrom(value: string) {
    setFrom(value);
    setPage(1);
  }

  function changeTo(value: string) {
    setTo(value);
    setPage(1);
  }

  return (
    <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6">
      <div className="w-full space-y-6">
        <header>
          <h2 className="text-2xl font-bold tracking-tight">Présences</h2>
          <p className="mt-1 text-muted-foreground">
            Consultez les arrivées et les départs enregistrés.
          </p>
        </header>

        <Card>
          <CardHeader className="gap-4 border-b sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <CardTitle>Historique des présences</CardTitle>
              <CardDescription>
                {attendancePage?.meta.total ?? 0} pointage
                {(attendancePage?.meta.total ?? 0) === 1 ? "" : "s"}.
              </CardDescription>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <label className="grid gap-1.5 text-sm font-medium">
                Du
                <Input
                  type="date"
                  value={from}
                  onChange={(event) => changeFrom(event.target.value)}
                  aria-label="Filtrer à partir de la date"
                  className="h-10"
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">Employé
                <select value={employeeId} onChange={(event) => { setEmployeeId(event.target.value); setPage(1); }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm">
                  <option value="">Tous les employés</option>{employees.map((employee) => <option key={employee.uuid} value={employee.uuid}>{employee.name} {employee.last_name}</option>)}
                </select>
              </label>
              <label className="grid gap-1.5 text-sm font-medium">Site
                <select value={siteId} onChange={(event) => { setSiteId(event.target.value); setPage(1); }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm">
                  <option value="">Tous les sites</option>{sites.map((site) => <option key={site.uuid} value={site.uuid}>{site.name}</option>)}
                </select>
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                Au
                <Input
                  type="date"
                  value={to}
                  onChange={(event) => changeTo(event.target.value)}
                  aria-label="Filtrer jusqu’à la date"
                  className="h-10"
                />
              </label>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table className="min-w-190">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Employé</TableHead>
                  <TableHead>Site</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Arrivée</TableHead>
                  <TableHead>Départ</TableHead>
                  <TableHead className="pr-5">Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {errorMessage ? (
                  <AdminTableStateRow colSpan={6} error={errorMessage} />
                ) : isLoading ? (
                  <AdminTableStateRow colSpan={6} loading />
                ) : attendancePage?.data.length ? (
                  attendancePage.data.map((attendance) => {
                    const statusLabel = attendance.is_late
                      ? attendance.checked_out_at
                        ? "Terminé · en retard"
                        : "En cours · en retard"
                      : attendance.checked_out_at
                        ? "Terminé"
                        : "En cours";

                    return (
                      <TableRow key={attendance.uuid}>
                        <TableCell className="pl-5 font-medium">
                          {attendance.user
                            ? `${attendance.user.name} ${attendance.user.last_name ?? ""}`.trim()
                            : "Employé indisponible"}
                        </TableCell>
                        <TableCell>
                          {attendance.work_site?.name ?? "Site indisponible"}
                        </TableCell>
                        <TableCell>
                          {formatDate(attendance.attendance_date)}
                        </TableCell>
                        <TableCell>
                          {formatTime(attendance.checked_in_at)}
                        </TableCell>
                        <TableCell>
                          {formatTime(attendance.checked_out_at)}
                        </TableCell>
                        <TableCell className="pr-5">
                          <Badge
                            variant={
                              attendance.is_late
                                ? "warning"
                                : attendance.checked_out_at
                                  ? "success"
                                  : "warning"
                            }
                          >
                            {statusLabel}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <AdminEmptyTableRow
                    colSpan={6}
                    icon={ClipboardCheck}
                    title="Aucun pointage pour le moment"
                    description="Les arrivées et départs apparaîtront ici dès que les données seront disponibles."
                  />
                )}
              </TableBody>
            </Table>
            {attendancePage && (
              <AdminPagination
                meta={attendancePage.meta}
                onPageChange={setPage}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
