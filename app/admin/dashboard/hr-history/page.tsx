"use client";

import { useState } from "react";
import { ScrollText } from "lucide-react";

import { AdminPagination } from "@/components/admin-pagination";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getQueryErrorMessage } from "@/lib/query-error";
import { useGetEmployeesQuery, useGetHrAuditLogsQuery } from "@/services/admin-api";

const actionLabels: Record<string, string> = {
  employee_created: "Dossier employé créé",
  employee_profile_updated: "Dossier employé modifié",
  employee_role_updated: "Rôle ou département modifié",
  employee_activated: "Compte employé réactivé",
  employee_deactivated: "Compte employé désactivé",
  salary_updated: "Rémunération modifiée",
  payroll_payment_delayed: "Versement de paie reporté",
  payroll_payment_approved: "Paie validée par une seconde personne",
  payroll_payment_marked_paid: "Paiement de paie confirmé",
  department_created: "Département créé",
  department_updated: "Département modifié",
  department_deleted: "Département supprimé",
  leave_request_reviewed: "Demande de congé examinée",
  employee_hr_request_reviewed: "Demande RH examinée",
  work_schedule_plan_updated: "Planning employé modifié",
  work_schedule_created: "Horaire créé",
  work_schedule_updated: "Horaire modifié",
  work_schedule_deleted: "Horaire supprimé",
  schedule_template_created: "Modèle d’horaire créé",
  schedule_template_updated: "Modèle d’horaire modifié",
  schedule_template_deleted: "Modèle d’horaire supprimé",
  schedule_template_applied: "Modèle appliqué à un employé",
  lifecycle_task_created: "Étape d’intégration ou de départ ajoutée",
  lifecycle_task_updated: "Étape d’intégration ou de départ mise à jour",
  lifecycle_task_deleted: "Étape d’intégration ou de départ supprimée",
};

function displayValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  if (typeof value === "boolean") return value ? "Oui" : "Non";
  return String(value);
}

function AuditChanges({ before, after }: { before: Record<string, unknown> | null; after: Record<string, unknown> | null }) {
  const fields = [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])];
  if (!fields.length) return <p className="text-xs text-muted-foreground">Aucun détail de changement.</p>;
  return <div className="grid gap-2 sm:grid-cols-2">{fields.map((field) => <div key={field} className="rounded-md bg-muted/50 p-2 text-xs"><p className="font-medium">{field.replaceAll("_", " ")}</p><p className="mt-1 text-muted-foreground">Avant : {displayValue(before?.[field])}</p><p className="text-foreground">Après : {displayValue(after?.[field])}</p></div>)}</div>;
}

export default function HrHistoryPage() {
  const [page, setPage] = useState(1);
  const [employeeId, setEmployeeId] = useState("");
  const employees = useGetEmployeesQuery({ page: 1 });
  const logs = useGetHrAuditLogsQuery({ page, ...(employeeId ? { employee_id: employeeId } : {}) });

  return <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6"><div className="w-full space-y-6">
    <header><h1 className="text-2xl font-bold tracking-tight">Historique RH</h1><p className="mt-1 text-muted-foreground">Consultez les changements effectués sur les dossiers employés, salaires, congés, départements et horaires.</p></header>
    <Card><CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle>Journal des changements</CardTitle><CardDescription>{logs.data?.meta.total ?? 0} événement(s) enregistré(s).</CardDescription></div><label className="grid gap-1.5 text-sm font-medium">Filtrer par employé<select value={employeeId} onChange={(event) => { setEmployeeId(event.target.value); setPage(1); }} className="h-10 min-w-64 rounded-lg border border-input bg-background px-3 text-sm"><option value="">Tous les événements</option>{employees.data?.data.map((employee) => <option key={employee.uuid} value={employee.uuid}>{employee.name} {employee.last_name}</option>)}</select></label></CardHeader>
      <CardContent className="space-y-3">{logs.error ? <p role="alert" className="text-sm text-destructive">{getQueryErrorMessage(logs.error, "Impossible de charger l’historique RH.")}</p> : logs.isLoading ? <p role="status" className="text-sm text-muted-foreground">Chargement de l’historique…</p> : logs.data?.data.length ? logs.data.data.map((log) => <article key={log.uuid} className="rounded-xl border p-4"><div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div className="flex items-start gap-3"><span className="mt-0.5 flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary"><ScrollText className="size-4" aria-hidden="true" /></span><div><h2 className="font-medium">{actionLabels[log.action] ?? log.action.replaceAll("_", " ")}</h2><p className="mt-1 text-sm text-muted-foreground">{log.employee?.name ? `Employé : ${log.employee.name} · ` : ""}{log.actor?.name ? `Par ${log.actor.name}` : "Compte supprimé"}</p></div></div><time className="text-xs text-muted-foreground">{new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Porto-Novo" }).format(new Date(log.created_at))}</time></div><details className="mt-3"><summary className="cursor-pointer text-sm text-primary">Voir les détails</summary><div className="mt-3"><AuditChanges before={log.before} after={log.after} /></div></details></article>) : <div className="rounded-lg border border-dashed px-4 py-8 text-center"><ScrollText className="mx-auto size-8 text-muted-foreground" aria-hidden="true" /><p className="mt-2 font-medium">Aucun changement enregistré</p><p className="mt-1 text-sm text-muted-foreground">Les prochaines modifications RH apparaîtront ici.</p></div>}
      {logs.data && <AdminPagination meta={logs.data.meta} onPageChange={setPage} />}</CardContent></Card>
  </div></main>;
}
