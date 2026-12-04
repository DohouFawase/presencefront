"use client";

import { useState, type FormEvent } from "react";
import { ClipboardCheck, Mail, Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { AdminPagination } from "@/components/admin-pagination";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getQueryErrorMessage } from "@/lib/query-error";
import {
  useAssignEmployeeTaskMutation,
  useGetAdminAssignedTasksQuery,
  useGetEmployeesQuery,
  useSendEmployeeMessageMutation,
} from "@/services/admin-api";

function formatDueDate(value: string | null) {
  const datePart = value?.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  if (!datePart) return "Date non disponible";

  const date = new Date(`${datePart}T12:00:00Z`);
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== datePart
  ) {
    return "Date non disponible";
  }

  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

export default function AdminMissionsPage() {
  const { data: employeePage } = useGetEmployeesQuery(1);
  const [taskPage, setTaskPage] = useState(1);
  const [taskSearch, setTaskSearch] = useState("");
  const [taskStatus, setTaskStatus] = useState("");
  const [taskEmployeeFilter, setTaskEmployeeFilter] = useState("");
  const { data: tasksPage } = useGetAdminAssignedTasksQuery({
    page: taskPage,
    ...(taskSearch.trim() ? { search: taskSearch.trim() } : {}),
    ...(taskStatus ? { status: taskStatus as "in_progress" | "completed" } : {}),
    ...(taskEmployeeFilter ? { employee_id: taskEmployeeFilter } : {}),
  });
  const [assignTask, { isLoading: isAssigning }] =
    useAssignEmployeeTaskMutation();
  const [sendMessage, { isLoading: isSending }] =
    useSendEmployeeMessageMutation();
  const employees =
    employeePage?.data.filter(
      (employee) => employee.role === "employee" && employee.is_active,
    ) ?? [];
  const [taskEmployee, setTaskEmployee] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [messageEmployee, setMessageEmployee] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  async function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await assignTask({
        employee_id: taskEmployee,
        title: taskTitle.trim(),
        ...(taskDescription.trim()
          ? { description: taskDescription.trim() }
          : {}),
        ...(dueDate ? { due_date: dueDate } : {}),
      }).unwrap();
      toast.success("Mission attribuée à l’employé.");
      setTaskTitle("");
      setTaskDescription("");
      setDueDate("");
    } catch (error) {
      toast.error(
        getQueryErrorMessage(error, "Impossible d’attribuer la mission."),
      );
    }
  }

  async function submitMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await sendMessage({
        employee_id: messageEmployee,
        subject: subject.trim(),
        body: body.trim(),
      }).unwrap();
      toast.success("Message privé envoyé.");
      setSubject("");
      setBody("");
    } catch (error) {
      toast.error(
        getQueryErrorMessage(error, "Impossible d’envoyer le message."),
      );
    }
  }

  return (
    <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6">
      <div className="w-full space-y-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight">
            Missions et messages
          </h1>
          <p className="mt-1 text-muted-foreground">
            Attribuez une mission ou transmettez une information privée à un
            employé.
          </p>
        </header>
        {!employees.length && (
          <p
            role="status"
            className="rounded-lg border bg-background p-4 text-sm text-muted-foreground"
          >
            Aucun employé actif n’est disponible.
          </p>
        )}
        <div className="grid gap-6 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ClipboardCheck className="size-5 text-primary" />
                <CardTitle>Attribuer une mission</CardTitle>
              </div>
              <CardDescription>
                L’employé la verra dans « Ma journée » et pourra la marquer
                comme terminée.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={submitTask}>
                <label className="block space-y-2 text-sm font-medium">
                  Employé
                  <select
                    required
                    value={taskEmployee}
                    onChange={(event) => setTaskEmployee(event.target.value)}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 font-normal"
                  >
                    <option value="">Sélectionner un employé</option>
                    {employees.map((employee) => (
                      <option key={employee.uuid} value={employee.uuid}>
                        {employee.name} {employee.last_name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-2 text-sm font-medium">
                  Titre
                  <Input
                    required
                    maxLength={180}
                    value={taskTitle}
                    onChange={(event) => setTaskTitle(event.target.value)}
                    placeholder="Ex. Préparer le rapport hebdomadaire"
                  />
                </label>
                <label className="block space-y-2 text-sm font-medium">
                  Description
                  <textarea
                    value={taskDescription}
                    onChange={(event) => setTaskDescription(event.target.value)}
                    maxLength={5000}
                    rows={4}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal"
                    placeholder="Détails et résultat attendu (facultatif)"
                  />
                </label>
                <label className="block space-y-2 text-sm font-medium">
                  Date limite (facultative)
                  <Input
                    type="date"
                    value={dueDate}
                    onChange={(event) => setDueDate(event.target.value)}
                  />
                </label>
                <Button
                  type="submit"
                  disabled={isAssigning || !employees.length || !taskEmployee}
                >
                  <ClipboardCheck />
                  {isAssigning ? "Attribution…" : "Attribuer la mission"}
                </Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Mail className="size-5 text-primary" />
                <CardTitle>Envoyer une information privée</CardTitle>
              </div>
              <CardDescription>
                Ce message sera visible uniquement par l’employé sélectionné et
                l’administration.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={submitMessage}>
                <label className="block space-y-2 text-sm font-medium">
                  Destinataire
                  <select
                    required
                    value={messageEmployee}
                    onChange={(event) => setMessageEmployee(event.target.value)}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 font-normal"
                  >
                    <option value="">Sélectionner un employé</option>
                    {employees.map((employee) => (
                      <option key={employee.uuid} value={employee.uuid}>
                        {employee.name} {employee.last_name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-2 text-sm font-medium">
                  Objet
                  <Input
                    required
                    maxLength={180}
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    placeholder="Objet du message"
                  />
                </label>
                <label className="block space-y-2 text-sm font-medium">
                  Message
                  <textarea
                    required
                    value={body}
                    onChange={(event) => setBody(event.target.value)}
                    maxLength={10000}
                    rows={8}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal"
                    placeholder="Écrivez votre information privée…"
                  />
                </label>
                <Button
                  type="submit"
                  disabled={isSending || !employees.length || !messageEmployee}
                >
                  <Send />
                  {isSending ? "Envoi…" : "Envoyer le message"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Missions récemment attribuées</CardTitle>
            <CardDescription>
              Suivez ici leur état d’avancement.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 rounded-lg border bg-muted/20 p-4 sm:grid-cols-3">
              <Input type="search" aria-label="Rechercher une mission" placeholder="Titre ou employé" value={taskSearch} onChange={(event) => { setTaskSearch(event.target.value); setTaskPage(1); }} />
              <select aria-label="Filtrer les missions par employé" value={taskEmployeeFilter} onChange={(event) => { setTaskEmployeeFilter(event.target.value); setTaskPage(1); }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm">
                <option value="">Tous les employés</option>{employees.map((employee) => <option key={employee.uuid} value={employee.uuid}>{employee.name} {employee.last_name}</option>)}
              </select>
              <select aria-label="Filtrer les missions par statut" value={taskStatus} onChange={(event) => { setTaskStatus(event.target.value); setTaskPage(1); }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm">
                <option value="">Tous les statuts</option><option value="in_progress">En cours</option><option value="completed">Terminées</option>
              </select>
            </div>
            {tasksPage?.data.length ? (
              tasksPage.data.map((task) => (
                <div
                  key={task.uuid}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-lg border p-3"
                >
                  <div>
                    <p className="font-medium">{task.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {task.employee
                        ? `${task.employee.name} ${task.employee.last_name ?? ""}`.trim()
                        : "Employé"}
                      {task.due_date
                        ? ` · Échéance ${formatDueDate(task.due_date)}`
                        : ""}
                    </p>
                  </div>
                  <span className="rounded-full bg-muted px-2.5 py-1 text-xs">
                    {task.completed_at ? "Terminée" : "En cours"}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                Aucune mission attribuée pour le moment.
              </p>
            )}
            {tasksPage && <AdminPagination meta={tasksPage.meta} onPageChange={setTaskPage} />}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
