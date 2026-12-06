"use client";

import { useState, type FormEvent } from "react";
import { FileText, Send } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getQueryErrorMessage } from "@/lib/query-error";
import { useCreateEmployeeHrRequestMutation, useGetMyEmployeeHrRequestsQuery } from "@/services/admin-api";
import type { EmployeeHrRequestType } from "@/types/admin";

const typeLabels: Record<EmployeeHrRequestType, string> = {
  resignation: "Demande de démission",
  salary_increase: "Demande d’augmentation",
  other: "Autre demande RH",
};

const statusLabels = { pending: "En attente", approved: "Approuvée", rejected: "Refusée" } as const;

function formatDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T12:00:00Z`);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "UTC" }).format(date) : "Date indisponible";
}

export default function EmployeeHrRequestsPage() {
  const requests = useGetMyEmployeeHrRequestsQuery(1);
  const [createRequest, { isLoading }] = useCreateEmployeeHrRequestMutation();
  const [type, setType] = useState<EmployeeHrRequestType>("other");
  const [reason, setReason] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [amount, setAmount] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await createRequest({
        type,
        reason: reason.trim(),
        ...((type === "resignation" || type === "salary_increase") && effectiveDate ? { requested_effective_date: effectiveDate } : {}),
        ...(type === "salary_increase" && amount ? { requested_monthly_amount: Number(amount) } : {}),
      }).unwrap();
      toast.success("Votre demande a été transmise au service RH.");
      setReason("");
      setEffectiveDate("");
      setAmount("");
    } catch (error) {
      toast.error(getQueryErrorMessage(error, "Impossible d’envoyer votre demande."));
    }
  }

  return (
    <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6">
      <div className="w-full space-y-6">
        <header><h2 className="text-2xl font-bold tracking-tight">Mes demandes RH</h2><p className="mt-1 text-muted-foreground">Envoyez une demande privée au service RH et suivez sa réponse.</p></header>
        <Card>
          <CardHeader><CardTitle>Nouvelle demande</CardTitle><CardDescription>Votre justification et les pièces de votre demande sont visibles par le RH et l’administration.</CardDescription></CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={(event) => void submit(event)}>
              <label className="grid gap-1.5 text-sm font-medium">Type de demande<select value={type} onChange={(event) => setType(event.target.value as EmployeeHrRequestType)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="other">Autre demande RH</option><option value="salary_increase">Demande d’augmentation</option><option value="resignation">Demande de démission</option></select></label>
              {(type === "resignation" || type === "salary_increase") && <label className="grid gap-1.5 text-sm font-medium">Date souhaitée<Input required type="date" value={effectiveDate} onChange={(event) => setEffectiveDate(event.target.value)} /></label>}
              {type === "salary_increase" && <label className="grid gap-1.5 text-sm font-medium">Salaire mensuel souhaité<Input required type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Montant brut mensuel" /></label>}
              <label className="grid gap-1.5 text-sm font-medium">Motif et détails<textarea required minLength={20} maxLength={5000} rows={5} value={reason} onChange={(event) => setReason(event.target.value)} placeholder={type === "resignation" ? "Expliquez votre décision et les éléments utiles à la préparation de votre départ." : type === "salary_increase" ? "Présentez les raisons de votre demande et les éléments qui la justifient." : "Décrivez votre demande et les éléments utiles à son traitement."} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal" /></label>
              <p className="text-xs text-muted-foreground">Les demandes sont privées. Vous recevrez une notification quand le RH aura répondu.</p>
              <Button type="submit" disabled={isLoading} className="cursor-pointer"><Send />{isLoading ? "Envoi…" : "Envoyer au RH"}</Button>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><div className="flex items-center gap-2"><FileText className="size-5 text-primary" /><CardTitle>Mes demandes envoyées</CardTitle></div><CardDescription>Consultez leur statut et les réponses du RH.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {requests.error ? <p role="alert" className="text-sm text-destructive">{getQueryErrorMessage(requests.error, "Impossible de charger vos demandes.")}</p> : requests.isLoading ? <p className="text-sm text-muted-foreground">Chargement…</p> : requests.data?.data.length ? requests.data.data.map((item) => <article key={item.uuid} className="rounded-lg border p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-medium">{typeLabels[item.type]}</h3><p className="mt-1 text-xs text-muted-foreground">Envoyée le {formatDate(item.created_at)}</p></div><Badge variant={item.status === "approved" ? "success" : item.status === "rejected" ? "destructive" : "warning"}>{statusLabels[item.status]}</Badge></div><p className="mt-3 whitespace-pre-wrap text-sm">{item.reason}</p>{item.requested_effective_date && <p className="mt-2 text-sm text-muted-foreground">Date demandée : {formatDate(item.requested_effective_date)}</p>}{item.requested_monthly_amount && <p className="mt-1 text-sm text-muted-foreground">Montant souhaité : {Number(item.requested_monthly_amount).toLocaleString("fr-FR")}</p>}{item.review_response && <div className="mt-3 rounded-md bg-muted/70 p-3 text-sm"><p className="font-medium">Réponse du RH{item.reviewer_name ? ` · ${item.reviewer_name}` : ""}</p><p className="mt-1 whitespace-pre-wrap">{item.review_response}</p>{item.approved_monthly_amount && <p className="mt-2">Nouveau salaire approuvé : {Number(item.approved_monthly_amount).toLocaleString("fr-FR")}</p>}</div>}</article>) : <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">Vous n’avez pas encore envoyé de demande RH.</p>}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
