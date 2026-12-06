"use client";

import { Bell, Eye } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getQueryErrorMessage } from "@/lib/query-error";
import { useGetNotificationsQuery, useMarkNotificationReadMutation } from "@/services/admin-api";

function labelFor(type: string) {
  switch (type) {
    case "birthday_greeting": return "Anniversaire";
    case "payroll_payment_delayed": return "Salaire reporté";
    case "payroll_payment_scheduled": return "Date de paie confirmée";
    case "payroll_payment_paid": return "Paie";
    case "leave_request_reviewed": return "Demande de congé";
    case "leave_request_submitted": return "Demande de congé";
    case "hr_request_reviewed": return "Réponse à une demande RH";
    case "late_arrival": return "Retard de pointage";
    case "employee_absence": return "Pointage manquant";
    default: return "Notification";
  }
}

function receivedAt(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(date)
    : "Date indisponible";
}

export default function EmployeeNotificationsPage() {
  const { data, isLoading, error } = useGetNotificationsQuery({ page: 1 }, { pollingInterval: 30_000 });
  const [markRead, { isLoading: isMarking }] = useMarkNotificationReadMutation();

  async function markAsRead(id: string) {
    try {
      await markRead(id).unwrap();
      toast.success("Notification marquée comme lue.");
    } catch (mutationError) {
      toast.error(getQueryErrorMessage(mutationError, "Impossible de mettre à jour la notification."));
    }
  }

  return (
    <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6">
      <div className="w-full space-y-6">
        <header><h2 className="text-2xl font-bold tracking-tight">Mes notifications</h2><p className="mt-1 text-muted-foreground">Consultez les messages et alertes liés à votre compte.</p></header>
        <Card>
          <CardHeader><CardTitle>Centre de notifications</CardTitle><CardDescription>{data?.meta.total ?? 0} notification(s), actualisées automatiquement.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {error ? <p role="alert" className="text-sm text-destructive">{getQueryErrorMessage(error, "Impossible de charger les notifications.")}</p> : isLoading ? <p className="text-sm text-muted-foreground">Chargement…</p> : data?.data.length ? data.data.map((notification) => <article key={notification.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border p-4">
              <div className="min-w-0 flex-1"><p className="text-xs font-medium uppercase tracking-wide text-primary">{labelFor(notification.data.type ?? notification.type)}</p><p className="mt-1 text-sm">{typeof notification.data.message === "string" ? notification.data.message : "Vous avez reçu une nouvelle notification."}</p><p className="mt-2 text-xs text-muted-foreground">{receivedAt(notification.created_at)}</p></div>
              {notification.read_at ? <span className="rounded-full bg-muted px-2.5 py-1 text-xs">Lue</span> : <Button type="button" variant="outline" size="sm" disabled={isMarking} onClick={() => void markAsRead(notification.id)} className="cursor-pointer"><Eye />Marquer comme lue</Button>}
            </article>) : <div className="rounded-lg border border-dashed p-8 text-center"><Bell className="mx-auto size-8 text-muted-foreground" /><p className="mt-3 font-medium">Aucune notification</p><p className="mt-1 text-sm text-muted-foreground">Les nouveaux messages apparaîtront ici.</p></div>}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
