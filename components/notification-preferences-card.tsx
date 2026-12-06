"use client";

import { useState, type FormEvent } from "react";
import { Bell, Save } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getQueryErrorMessage } from "@/lib/query-error";
import { useGetNotificationPreferencesQuery, useUpdateNotificationPreferencesMutation } from "@/services/admin-api";
import type { NotificationPreferences } from "@/types/admin";

const options: { id: keyof NotificationPreferences; label: string; description: string }[] = [
  { id: "missingAttendance", label: "Pointages manquants", description: "Alertes lorsqu’un employé n’effectue pas son pointage." },
  { id: "lateArrivals", label: "Arrivées en retard", description: "Alertes lorsqu’un employé pointe après la marge autorisée." },
  { id: "leaveRequests", label: "Demandes de congé", description: "Notifications à la soumission ou à la décision sur une demande." },
  { id: "birthdayGreetings", label: "Messages d’anniversaire", description: "Recevoir un message de vœux le jour de votre anniversaire." },
  { id: "salaryUpdates", label: "Informations sur le salaire", description: "Recevoir les notifications privées concernant le statut ou le report de votre salaire." },
  { id: "hrRequests", label: "Demandes RH", description: "Recevoir les confirmations et décisions liées à vos demandes RH." },
];

export function NotificationPreferencesCard() {
  const { data, isLoading, error } = useGetNotificationPreferencesQuery();
  const [savePreferences, { isLoading: isSaving }] = useUpdateNotificationPreferencesMutation();
  const [draft, setDraft] = useState<NotificationPreferences | null>(null);
  const preferences = draft ?? data?.data ?? { missingAttendance: true, lateArrivals: true, leaveRequests: true, birthdayGreetings: true, salaryUpdates: true, hrRequests: true };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const result = await savePreferences(preferences).unwrap();
      setDraft(result.data);
      toast.success("Préférences de notifications enregistrées.");
    } catch (saveError) {
      toast.error(getQueryErrorMessage(saveError, "Impossible d’enregistrer les préférences."));
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2"><Bell className="size-5 text-primary" aria-hidden="true" /><CardTitle>Préférences de notifications</CardTitle></div>
        <CardDescription>Choisissez les alertes que vous souhaitez recevoir dans votre espace et en temps réel.</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? <p className="text-sm text-muted-foreground">Chargement des préférences…</p> : error ? <p role="alert" className="text-sm text-destructive">{getQueryErrorMessage(error, "Impossible de charger vos préférences.")}</p> : (
          <form className="space-y-4" onSubmit={submit}>
            <div className="divide-y">
              {options.map((option) => <label key={option.id} htmlFor={`notification-${option.id}`} className="flex cursor-pointer items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
                <span className="space-y-1"><span className="block text-sm font-medium">{option.label}</span><span className="block text-sm text-muted-foreground">{option.description}</span></span>
                <input id={`notification-${option.id}`} type="checkbox" checked={preferences[option.id]} onChange={(event) => setDraft((current) => ({ ...preferences, ...current, [option.id]: event.target.checked }))} className="mt-1 size-4 shrink-0 accent-primary" />
              </label>)}
            </div>
            <Button type="submit" disabled={isSaving} className="cursor-pointer"><Save />{isSaving ? "Enregistrement…" : "Enregistrer les préférences"}</Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
