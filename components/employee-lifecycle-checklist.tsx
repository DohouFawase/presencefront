"use client";

import { useState } from "react";
import { Check, Circle, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getQueryErrorMessage } from "@/lib/query-error";
import { useCreateEmployeeLifecycleTaskMutation, useDeleteEmployeeLifecycleTaskMutation, useGetEmployeeLifecycleTasksQuery, useUpdateEmployeeLifecycleTaskMutation } from "@/services/admin-api";

const phases = [
  { id: "onboarding" as const, title: "Arrivée", description: "Étapes d’intégration du salarié." },
  { id: "offboarding" as const, title: "Départ", description: "Étapes à préparer au départ du salarié." },
];

export function EmployeeLifecycleChecklist({ employeeUuid }: { employeeUuid: string }) {
  const tasks = useGetEmployeeLifecycleTasksQuery(employeeUuid);
  const [createTask, createState] = useCreateEmployeeLifecycleTaskMutation();
  const [updateTask, updateState] = useUpdateEmployeeLifecycleTaskMutation();
  const [deleteTask, deleteState] = useDeleteEmployeeLifecycleTaskMutation();
  const [titles, setTitles] = useState({ onboarding: "", offboarding: "" });

  async function addTask(phase: "onboarding" | "offboarding") {
    const title = titles[phase].trim();
    if (!title) return;
    try {
      await createTask({ employeeUuid, phase, title }).unwrap();
      setTitles((current) => ({ ...current, [phase]: "" }));
      toast.success("Étape ajoutée à la liste.");
    } catch (error) {
      toast.error(getQueryErrorMessage(error, "Impossible d’ajouter cette étape."));
    }
  }

  async function toggleTask(uuid: string, completed: boolean) {
    try {
      await updateTask({ uuid, employeeUuid, completed }).unwrap();
    } catch (error) {
      toast.error(getQueryErrorMessage(error, "Impossible de modifier cette étape."));
    }
  }

  async function removeTask(uuid: string) {
    try {
      await deleteTask({ uuid, employeeUuid }).unwrap();
      toast.success("Étape supprimée.");
    } catch (error) {
      toast.error(getQueryErrorMessage(error, "Impossible de supprimer cette étape."));
    }
  }

  return <Card><CardHeader><CardTitle>Parcours du salarié</CardTitle><CardDescription>Suivez l’intégration et préparez les étapes de départ. Les listes initiales sont créées automatiquement.</CardDescription></CardHeader><CardContent className="grid gap-5 lg:grid-cols-2">
    {tasks.error && <p role="alert" className="text-sm text-destructive lg:col-span-2">{getQueryErrorMessage(tasks.error, "Impossible de charger les listes RH.")}</p>}
    {phases.map((phase) => {
      const phaseTasks = tasks.data?.data.filter((task) => task.phase === phase.id) ?? [];
      const doneCount = phaseTasks.filter((task) => task.completed_at).length;
      return <section key={phase.id} className="space-y-3 rounded-xl border p-4">
        <div><h3 className="font-semibold">{phase.title}</h3><p className="text-sm text-muted-foreground">{phase.description} {doneCount}/{phaseTasks.length} terminée(s)</p></div>
        {tasks.isLoading ? <p className="text-sm text-muted-foreground">Chargement…</p> : phaseTasks.map((task) => <div key={task.uuid} className="flex items-start gap-2">
          <Button type="button" size="icon" variant="ghost" aria-label={task.completed_at ? `Rouvrir ${task.title}` : `Terminer ${task.title}`} disabled={updateState.isLoading} onClick={() => void toggleTask(task.uuid, !task.completed_at)}>{task.completed_at ? <Check className="text-status-success" /> : <Circle />}</Button>
          <p className={`min-w-0 flex-1 pt-2 text-sm ${task.completed_at ? "text-muted-foreground line-through" : ""}`}>{task.title}</p>
          <Button type="button" size="icon" variant="ghost" aria-label={`Supprimer ${task.title}`} disabled={deleteState.isLoading} onClick={() => void removeTask(task.uuid)}><Trash2 /></Button>
        </div>)}
        <div className="flex gap-2"><Input aria-label={`Nouvelle étape ${phase.title.toLowerCase()}`} value={titles[phase.id]} onChange={(event) => setTitles((current) => ({ ...current, [phase.id]: event.target.value }))} maxLength={255} placeholder="Ajouter une étape…" onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void addTask(phase.id); } }} /><Button type="button" size="icon" aria-label={`Ajouter une étape ${phase.title.toLowerCase()}`} disabled={createState.isLoading || !titles[phase.id].trim()} onClick={() => void addTask(phase.id)}><Plus /></Button></div>
      </section>;
    })}
  </CardContent></Card>;
}
