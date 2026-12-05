"use client";

import { useMemo, useState } from "react";
import {
  ChartColumn,
  FileSpreadsheet,
  Printer,
  UsersRound,
} from "lucide-react";

import { AdminEmptyTableRow } from "@/components/admin-empty-table-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import {
  useGetAttendanceReportFiltersQuery,
  useGetAttendanceReportQuery,
} from "@/services/admin-api";
import type {
  AttendanceReportEmployee,
} from "@/types/admin";

function formatMinutes(minutes: number) {
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

function downloadFile(path: string) {
  const anchor = document.createElement("a");
  anchor.href = path;
  anchor.download = "rapport-presences.xlsx";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

function EmployeeReportRow({
  employee,
}: {
  employee: AttendanceReportEmployee;
}) {
  return (
    <TableRow>
      <TableCell className="pl-5 font-medium">{employee.employee_name}</TableCell>
      <TableCell>{employee.sites.join(", ") || "—"}</TableCell>
      <TableCell>{employee.attendance_count}</TableCell>
      <TableCell>{formatMinutes(employee.worked_minutes)}</TableCell>
      <TableCell>
        <Badge variant={employee.late_arrivals ? "warning" : "secondary"}>
          {employee.late_arrivals}
        </Badge>
        <span className="ml-2 text-sm text-muted-foreground">
          {formatMinutes(employee.late_minutes)}
        </span>
      </TableCell>
      <TableCell>{employee.absence_alerts}</TableCell>
      <TableCell>
        <span className="block text-sm">
          Payés : {employee.paid_leave_requests}
        </span>
        <span className="block text-sm text-muted-foreground">
          Maladie : {employee.sick_leave_requests} · Sans solde :{" "}
          {employee.unpaid_leave_requests} · Injustifiées :{" "}
          {employee.unjustified_absence_requests}
        </span>
      </TableCell>
    </TableRow>
  );
}

export default function ReportsPage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [workSiteId, setWorkSiteId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const filters = useMemo(
    () => ({
      from,
      to,
      ...(employeeId ? { user_id: employeeId } : {}),
      ...(workSiteId ? { work_site_id: workSiteId } : {}),
      ...(departmentId ? { department_id: departmentId } : {}),
    }),
    [departmentId, employeeId, from, to, workSiteId],
  );
  const {
    data: filterOptions,
    isLoading: isLoadingOptions,
    error: optionsError,
  } = useGetAttendanceReportFiltersQuery();
  const {
    currentData: report,
    isLoading: isLoadingReport,
    error: reportError,
  } = useGetAttendanceReportQuery(filters, {
    skip: !from || !to,
  });
  const reportErrorMessage = reportError
    ? getQueryErrorMessage(reportError, "Impossible de générer le rapport.")
    : undefined;
  const optionsErrorMessage = optionsError
    ? getQueryErrorMessage(
        optionsError,
        "Impossible de charger les filtres du rapport.",
      )
    : undefined;

  return (
    <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6 print:bg-white print:p-0">
      <style jsx global>{`
        @page {
          size: landscape;
          margin: 12mm;
        }

        @media print {
          body * {
            visibility: hidden !important;
          }

          #attendance-report-print,
          #attendance-report-print * {
            visibility: visible !important;
          }

          #attendance-report-print {
            position: absolute;
            inset: 0;
            width: 100%;
            background: white !important;
            color: #20252b !important;
          }

          #attendance-report-print table {
            width: 100% !important;
            min-width: 0 !important;
            font-size: 8pt !important;
          }

          #attendance-report-print th,
          #attendance-report-print td {
            padding: 5px !important;
          }
        }
      `}</style>
      <div className="w-full space-y-6">
        <header className="print:hidden">
          <h2 className="text-2xl font-bold tracking-tight">
            Rapports et statistiques
          </h2>
          <p className="mt-1 text-muted-foreground">
            Analysez les heures travaillées, les retards, les absences et les
            demandes approuvées.
          </p>
        </header>

        <Card className="print:hidden">
          <CardHeader>
            <CardTitle>Filtres du rapport</CardTitle>
            <CardDescription>
              La période est obligatoire et ne peut pas dépasser 366 jours.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <label className="grid gap-1.5 text-sm font-medium">
              Du
              <Input
                type="date"
                required
                value={from}
                onChange={(event) => setFrom(event.target.value)}
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Département
              <select className="h-10 rounded-lg border border-input bg-background px-3 text-sm" value={departmentId} onChange={(event) => setDepartmentId(event.target.value)} disabled={isLoadingOptions || Boolean(optionsError)}>
                <option value="">Tous les départements</option>
                {filterOptions?.departments.map((department) => <option key={department.uuid} value={department.uuid}>{department.name}</option>)}
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Au
              <Input
                type="date"
                required
                min={from || undefined}
                value={to}
                onChange={(event) => setTo(event.target.value)}
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Employé
              <select
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                value={employeeId}
                onChange={(event) => setEmployeeId(event.target.value)}
                disabled={isLoadingOptions || Boolean(optionsError)}
              >
                <option value="">Tous les employés</option>
                {filterOptions?.employees.map((employee) => (
                  <option key={employee.uuid} value={employee.uuid}>
                    {employee.name} {employee.last_name ?? ""}
                    {employee.is_active ? "" : " (désactivé)"}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Site
              <select
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                value={workSiteId}
                onChange={(event) => setWorkSiteId(event.target.value)}
                disabled={isLoadingOptions || Boolean(optionsError)}
              >
                <option value="">Tous les sites</option>
                {filterOptions?.work_sites.map((site) => (
                  <option key={site.uuid} value={site.uuid}>
                    {site.name}
                    {site.is_active ? "" : " (inactif)"}
                  </option>
                ))}
              </select>
            </label>
            {optionsErrorMessage && (
              <p role="alert" className="text-sm text-destructive sm:col-span-2">
                {optionsErrorMessage}
              </p>
            )}
          </CardContent>
        </Card>

        {reportErrorMessage && (
          <p role="alert" className="text-sm text-destructive">
            {reportErrorMessage}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2 print:hidden">
          <Button
            type="button"
            variant="outline"
            disabled={!report || isLoadingReport}
            onClick={() => {
              const params = new URLSearchParams({ from, to, ...(employeeId ? { user_id: employeeId } : {}), ...(workSiteId ? { work_site_id: workSiteId } : {}), ...(departmentId ? { department_id: departmentId } : {}) });
              downloadFile(`/api/backend/v1/admin/reports/attendance/export?${params.toString()}`);
            }}
          >
            <FileSpreadsheet aria-hidden="true" />
            Exporter Excel
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!report || isLoadingReport}
            onClick={() => window.print()}
          >
            <Printer aria-hidden="true" />
            Imprimer / PDF
          </Button>
        </div>

        <section id="attendance-report-print" className="space-y-6">
          <header className="hidden print:block">
            <h1 className="text-xl font-bold">Rapport de présence</h1>
            {report && (
              <p className="text-sm">
                Période : {report.period.from} — {report.period.to}
              </p>
            )}
          </header>

          {isLoadingReport ? (
            <Card>
              <CardContent className="py-8">
                <p role="status" className="text-sm text-muted-foreground">
                  Génération du rapport…
                </p>
              </CardContent>
            </Card>
          ) : report ? (
            <>
              <section
                aria-label="Synthèse du rapport"
                className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
              >
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardDescription>Employés</CardDescription>
                    <UsersRound
                      className="size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-semibold">
                      {report.summary.employees_count}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardDescription>Heures travaillées</CardDescription>
                    <ChartColumn
                      className="size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-semibold">
                      {formatMinutes(report.summary.worked_minutes)}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardDescription>Retards</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-semibold">
                      {report.summary.late_arrivals}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatMinutes(report.summary.late_minutes)} cumulées
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardDescription>Absences alertées</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-semibold">
                      {report.summary.absence_alerts}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardDescription>Congés approuvés</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-semibold">
                      {report.summary.approved_leave_requests}
                    </p>
                  </CardContent>
                </Card>
              </section>

              <Card>
                <CardHeader className="border-b">
                  <CardTitle>Détail par employé</CardTitle>
                  <CardDescription>
                    Les retards sont comptés après le délai de grâce. Les heures
                    reposent sur les pointages d’arrivée et de départ complets.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <Table className="min-w-275">
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="pl-5">Employé</TableHead>
                        <TableHead>Sites</TableHead>
                        <TableHead>Pointages</TableHead>
                        <TableHead>Temps travaillé</TableHead>
                        <TableHead>Retards</TableHead>
                        <TableHead>Absences</TableHead>
                        <TableHead className="pr-5">
                          Demandes approuvées
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.employees.length ? (
                        report.employees.map((employee) => (
                          <EmployeeReportRow
                            key={employee.employee_uuid}
                            employee={employee}
                          />
                        ))
                      ) : (
                        <AdminEmptyTableRow
                          colSpan={7}
                          icon={FileSpreadsheet}
                          title="Aucune donnée pour cette période"
                          description="Modifiez la période ou les filtres pour afficher des résultats."
                        />
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card className="print:hidden">
              <CardContent className="py-8 text-sm text-muted-foreground">
                Choisissez une période pour générer le rapport.
              </CardContent>
            </Card>
          )}
        </section>
      </div>
    </main>
  );
}
