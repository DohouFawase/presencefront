"use client";

import { useState, type FormEvent } from "react";
import { Lightbulb, Save } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getQueryErrorMessage } from "@/lib/query-error";
import { useGetMySkillsQuery, useUpdateMySkillsMutation } from "@/services/admin-api";

export function EmployeeSkillsCard() {
  const { data, isLoading } = useGetMySkillsQuery();
  const [updateSkills, { isLoading: isSaving }] = useUpdateMySkillsMutation();
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? data?.data.join(", ") ?? "";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const skills = [...new Set(value.split(/[\n,;]+/).map((item) => item.trim()).filter(Boolean))];
    try {
      await updateSkills(skills).unwrap();
      toast.success("Vos compétences ont été enregistrées.");
    } catch (error) {
      toast.error(getQueryErrorMessage(error, "Impossible d’enregistrer vos compétences."));
    }
  }

  return (
    <Card className="mt-4">
      <CardHeader>
        <div className="flex items-center gap-2"><Lightbulb className="size-5 text-primary" /><CardTitle>Mes compétences</CardTitle></div>
        <CardDescription>Ajoutez vos compétences et outils maîtrisés. Ils aideront l’administration à vous proposer des missions adaptées.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-3" onSubmit={submit}>
          <label htmlFor="employee-skills" className="text-sm font-medium">Compétences, séparées par des virgules</label>
          <textarea id="employee-skills" value={value} onChange={(event) => setDraft(event.target.value)} maxLength={2000} rows={3} disabled={isLoading} placeholder="Ex. Laravel, gestion de projet, Excel, support réseau" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <p className="text-xs text-muted-foreground">Vous pouvez en saisir jusqu’à 30. Seuls les administrateurs et RH les verront pour préparer les missions.</p>
          <Button type="submit" disabled={isSaving || isLoading} className="cursor-pointer"><Save />{isSaving ? "Enregistrement…" : "Enregistrer mes compétences"}</Button>
        </form>
      </CardContent>
    </Card>
  );
}
