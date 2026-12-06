"use client";

import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AdminPagination } from "@/components/admin-pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getQueryErrorMessage } from "@/lib/query-error";
import { useGetAdminEmployeeHrRequestsQuery, useReviewEmployeeHrRequestMutation } from "@/services/admin-api";
import type { EmployeeHrRequest, EmployeeHrRequestStatus, EmployeeHrRequestType } from "@/types/admin";

const types: Record<EmployeeHrRequestType, string> = { resignation: "Démission", salary_increase: "Augmentation", other: "Autre demande" };
const statuses: Record<EmployeeHrRequestStatus, string> = { pending: "En attente", approved: "Approuvée", rejected: "Refusée" };
const variants = { pending: "warning", approved: "success", rejected: "destructive" } as const;
function formatDate(value: string) {
  const parsed = new Date(value.length === 10 ? `${value}T12:00:00Z` : value);
  return Number.isFinite(parsed.getTime()) ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "UTC" }).format(parsed) : "Date indisponible";
}

export default function HrRequestsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<EmployeeHrRequestStatus | "all">("pending");
  const [type, setType] = useState<EmployeeHrRequestType | "all">("all");
  const [search, setSearch] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [decision, setDecision] = useState<"approved" | "rejected">("approved");
  const [response, setResponse] = useState("");
  const [amount, setAmount] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const query = useGetAdminEmployeeHrRequestsQuery({ page, ...(status === "all" ? {} : { status }), ...(type === "all" ? {} : { type }), ...(search.trim() ? { search: search.trim() } : {}) });
  const [review, { isLoading: isReviewing }] = useReviewEmployeeHrRequestMutation();
  const selected = useMemo(() => query.data?.data.find((item) => item.uuid === active) ?? null, [active, query.data]);

  function openReview(item: EmployeeHrRequest) {
    setActive(item.uuid);
    setDecision("approved");
    setResponse("");
    setAmount(item.requested_monthly_amount ?? "");
    setEffectiveDate(item.requested_effective_date?.slice(0, 10) ?? "");
  }

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    try {
      await review({ uuid: selected.uuid, status: decision, review_response: response.trim(), ...(decision === "approved" && selected.type === "salary_increase" ? { approved_monthly_amount: Number(amount), approved_effective_date: effectiveDate } : {}), ...(decision === "approved" && selected.type === "resignation" ? { approved_effective_date: effectiveDate } : {}) }).unwrap();
      toast.success(decision === "approved" ? "Demande approuvée." : "Demande refusée.");
      setActive(null);
    } catch (error) { toast.error(getQueryErrorMessage(error, "Impossible d’examiner cette demande.")); }
  }

  return <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6"><div className="w-full space-y-6">
    <header><h1 className="text-2xl font-bold tracking-tight">Demandes RH</h1><p className="mt-1 text-muted-foreground">Examinez les demandes privées des employés, consignez votre réponse et suivez chaque décision.</p></header>
    <Card><CardHeader><CardTitle>Demandes reçues</CardTitle><CardDescription>{query.data?.meta.total ?? 0} demande(s) · les motifs sont visibles uniquement aux personnes autorisées du RH et de l’administration.</CardDescription><div className="grid gap-3 pt-2 sm:grid-cols-3">
      <Input aria-label="Rechercher un employé" placeholder="Rechercher un employé…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
      <select aria-label="Filtrer par statut" value={status} onChange={(event) => { setStatus(event.target.value as typeof status); setPage(1); }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="pending">En attente</option><option value="all">Tous les statuts</option><option value="approved">Approuvées</option><option value="rejected">Refusées</option></select>
      <select aria-label="Filtrer par type" value={type} onChange={(event) => { setType(event.target.value as typeof type); setPage(1); }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="all">Tous les types</option><option value="resignation">Démission</option><option value="salary_increase">Augmentation</option><option value="other">Autre demande</option></select>
    </div></CardHeader><CardContent className="space-y-4">
      {query.error ? <p role="alert" className="text-sm text-destructive">{getQueryErrorMessage(query.error, "Impossible de charger les demandes RH.")}</p> : query.isLoading ? <p role="status" className="text-sm text-muted-foreground">Chargement…</p> : query.data?.data.length ? query.data.data.map((item) => <article key={item.uuid} className="space-y-3 rounded-xl border bg-background p-4">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">{types[item.type]} · {item.employee?.name} {item.employee?.last_name}</h2><p className="mt-1 text-xs text-muted-foreground">{item.employee?.department ? `${item.employee.department} · ` : ""}Reçue le {formatDate(item.created_at)}</p></div><Badge variant={variants[item.status]}>{statuses[item.status]}</Badge></div>
        <p className="whitespace-pre-wrap text-sm">{item.reason}</p>
        {item.requested_effective_date && <p className="text-sm text-muted-foreground">Date souhaitée : {formatDate(item.requested_effective_date)}</p>}
        {item.requested_monthly_amount && <p className="text-sm text-muted-foreground">Salaire mensuel souhaité : {Number(item.requested_monthly_amount).toLocaleString("fr-FR")}</p>}
        {item.review_response && <div className="rounded-md bg-muted/60 p-3 text-sm"><p className="font-medium">Décision de {item.reviewer_name ?? "RH"}{item.reviewed_at ? ` · ${formatDate(item.reviewed_at)}` : ""}</p><p className="mt-1 whitespace-pre-wrap">{item.review_response}</p>{item.approved_monthly_amount && <p className="mt-2">Salaire approuvé : {Number(item.approved_monthly_amount).toLocaleString("fr-FR")} à partir du {item.approved_effective_date ? formatDate(item.approved_effective_date) : "—"}</p>}{item.type === "resignation" && item.status === "approved" && <p className="mt-2 text-muted-foreground">Préparez le départ avec la liste de contrôle d’offboarding. Le compte reste actif jusqu’à sa désactivation administrative.</p>}</div>}
        {item.status === "pending" && <Button type="button" className="cursor-pointer" onClick={() => openReview(item)}>Examiner la demande</Button>}
        {selected?.uuid === item.uuid && <form onSubmit={(event) => void submitReview(event)} className="space-y-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
          <h3 className="font-medium">Enregistrer une décision</h3>
          <label className="grid gap-1.5 text-sm font-medium">Décision<select value={decision} onChange={(event) => setDecision(event.target.value as typeof decision)} className="h-10 rounded-lg border border-input bg-background px-3"><option value="approved">Approuver</option><option value="rejected">Refuser</option></select></label>
          {decision === "approved" && (item.type === "resignation" || item.type === "salary_increase") && <label className="grid gap-1.5 text-sm font-medium">Date d’effet<Input required type="date" value={effectiveDate} onChange={(event) => setEffectiveDate(event.target.value)} /></label>}
          {decision === "approved" && item.type === "salary_increase" && <label className="grid gap-1.5 text-sm font-medium">Salaire mensuel approuvé<Input required type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} /></label>}
          <label className="grid gap-1.5 text-sm font-medium">Réponse à l’employé (obligatoire)<textarea required minLength={5} maxLength={2000} rows={3} value={response} onChange={(event) => setResponse(event.target.value)} className="rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal" placeholder="Expliquez la décision et les prochaines étapes." /></label>
          <div className="flex flex-wrap gap-2"><Button type="submit" disabled={isReviewing || response.trim().length < 5} className="cursor-pointer">{isReviewing ? "Enregistrement…" : "Enregistrer la décision"}</Button><Button type="button" variant="outline" onClick={() => setActive(null)} className="cursor-pointer">Annuler</Button></div>
        </form>}
      </article>) : <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">Aucune demande pour ces filtres.</div>}
      {query.data && <AdminPagination meta={query.data.meta} onPageChange={setPage} />}
    </CardContent></Card>
  </div></main>;
}
