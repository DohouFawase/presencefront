"use client";

import { Banknote } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getQueryErrorMessage } from "@/lib/query-error";
import { useGetMyPayrollPaymentsQuery } from "@/services/admin-api";
import type { PayrollPayment } from "@/types/admin";

const statusLabels: Record<PayrollPayment["status"], string> = {
  scheduled: "Prévu",
  delayed: "Reporté",
  paid: "Payé confirmé",
};

function formatDate(value: string) {
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "long",
        timeZone: "UTC",
      }).format(date)
    : "Date indisponible";
}

export default function EmployeePayrollPage() {
  const { data, error, isLoading } = useGetMyPayrollPaymentsQuery(1);

  return (
    <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6">
      <div className="w-full space-y-6">
        <header>
          <h2 className="text-2xl font-bold tracking-tight">Ma paie</h2>
          <p className="mt-1 text-muted-foreground">
            Consultez les échéances de vos salaires fixes et les informations de
            versement.
          </p>
        </header>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Banknote className="size-5 text-primary" />
              <CardTitle>Historique et échéances</CardTitle>
            </div>
            <CardDescription>
              Les dates sont communiquées par le RH. Un état « payé confirmé »
              indique que le paiement a été confirmé par l’administration.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {getQueryErrorMessage(
                  error,
                  "Impossible de charger vos informations de paie.",
                )}
              </p>
            ) : isLoading ? (
              <p className="text-sm text-muted-foreground">Chargement…</p>
            ) : data?.data.length ? (
              data.data.map((payment) => (
                <article
                  key={payment.uuid}
                  className="rounded-lg border bg-background p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">
                        Salaire fixe · {payment.period}
                      </h3>
                      <p className="mt-1 text-lg font-semibold">
                        {Number(payment.amount).toLocaleString("fr-FR")}{" "}
                        {payment.currency}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {payment.status === "paid"
                          ? `Paiement confirmé le ${payment.paid_at ? formatDate(payment.paid_at.slice(0, 10)) : ""}`
                          : payment.approval_status === "pending"
                            ? `Date proposée : ${formatDate(payment.expected_on)} · en attente de validation RH`
                            : `Date prévue : ${formatDate(payment.expected_on)}`}
                      </p>
                    </div>
                    <Badge
                      variant={payment.approval_status === "pending" ? "warning" : payment.status === "paid" ? "success" : payment.status === "delayed" ? "warning" : "secondary"}
                    >
                      {payment.approval_status === "pending" ? "Approbation en attente" : statusLabels[payment.status]}
                    </Badge>
                  </div>
                  {payment.employee_message && (
                    <p className="mt-3 rounded-md bg-muted/70 p-3 text-sm">
                      {payment.employee_message}
                    </p>
                  )}
                </article>
              ))
            ) : (
              <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                Aucune échéance de paie n’est encore disponible. Le RH publiera
                votre calendrier de versement ici.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
