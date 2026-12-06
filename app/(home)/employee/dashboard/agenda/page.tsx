"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, Circle, Clock3, ListTodo } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getQueryErrorMessage } from "@/lib/query-error";
import { useGetDailyTasksRangeQuery, useGetMyAssignedTasksQuery, useGetMyLeaveRequestsQuery, useGetMyWorkSchedulesQuery } from "@/services/admin-api";
import type { AssignedTask, DailyTask, LeaveRequest, WorkSchedule } from "@/types/admin";

function localDateString(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function weekStartDate(value?: string) {
  const date = value ? new Date(`${value}T12:00:00`) : new Date();
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return localDateString(date);
}

function addDays(value: string, days: number) {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + days);
  return localDateString(date);
}

function getWeekday(value: string) {
  return (new Date(`${value}T12:00:00`).getDay() + 6) % 7 + 1;
}

function displayDate(value: string, options: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) {
  return new Intl.DateTimeFormat("fr-FR", options).format(new Date(`${value}T12:00:00`));
}

const leaveStatus = (status: LeaveRequest["status"]) => status === "pending" ? "En attente" : status === "approved" ? "Approuvé" : "Refusé";

function ScheduleItem({ schedule }: { schedule: WorkSchedule }) {
  return <div className="flex items-start gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3"><Clock3 className="mt-0.5 size-4 text-primary" aria-hidden="true" /><div><p className="text-sm font-medium">Horaire · {schedule.start_time.slice(0, 5)}–{schedule.end_time.slice(0, 5)}</p><p className="text-xs text-muted-foreground">{schedule.work_site?.name ?? "Site de travail"} · marge de {schedule.grace_period_minutes} min</p></div></div>;
}

function DailyTaskItem({ task }: { task: DailyTask }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border p-3">
      {task.completed ? (
        <CheckCircle2 className="mt-0.5 size-4 text-status-success" aria-hidden="true" />
      ) : (
        <Circle className="mt-0.5 size-4 text-muted-foreground" aria-hidden="true" />
      )}
      <div>
        <p className={`text-sm font-medium ${task.completed ? "text-muted-foreground line-through" : ""}`}>{task.title}</p>
        {task.description && <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{task.description}</p>}
      </div>
    </div>
  );
}

function AssignmentItem({ task }: { task: AssignedTask }) {
  return <div className="flex items-start gap-3 rounded-lg border p-3">{task.completed_at ? <CheckCircle2 className="mt-0.5 size-4 text-status-success" aria-hidden="true" /> : <ListTodo className="mt-0.5 size-4 text-primary" aria-hidden="true" />}<div><p className={`text-sm font-medium ${task.completed_at ? "text-muted-foreground line-through" : ""}`}>{task.title}</p>{task.description && <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{task.description}</p>}{task.due_date && <p className="mt-1 text-xs text-muted-foreground">Échéance : {displayDate(task.due_date, { dateStyle: "medium" })}</p>}</div></div>;
}

function LeaveItem({ leave }: { leave: LeaveRequest }) {
  return <div className="flex items-start gap-3 rounded-lg border border-status-warning/30 bg-status-warning/5 p-3"><CalendarDays className="mt-0.5 size-4 text-status-warning" aria-hidden="true" /><div><p className="text-sm font-medium">Demande de congé · {leaveStatus(leave.status)}</p><p className="text-xs text-muted-foreground">{displayDate(leave.start_date, { dateStyle: "medium" })}{leave.end_date !== leave.start_date ? ` au ${displayDate(leave.end_date, { dateStyle: "medium" })}` : ""}</p></div></div>;
}

export default function EmployeeAgendaPage() {
  const [weekStart, setWeekStart] = useState(() => weekStartDate());
  const weekEnd = addDays(weekStart, 6);
  const schedules = useGetMyWorkSchedulesQuery();
  const tasks = useGetDailyTasksRangeQuery({ from: weekStart, to: weekEnd });
  const assignments = useGetMyAssignedTasksQuery();
  const leaves = useGetMyLeaveRequestsQuery(1);
  const dates = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const dailyTasks = tasks.data?.data ?? [];
  const assignedTasks = assignments.data?.data ?? [];
  const leaveRequests = leaves.data?.data.filter((leave) => leave.status !== "rejected") ?? [];
  const unscheduledAssignments = assignedTasks.filter((task) => !task.completed_at && (!task.due_date || task.due_date < weekStart));
  const weekLabel = `${displayDate(weekStart, { day: "numeric", month: "long" })} – ${displayDate(weekEnd, { day: "numeric", month: "long", year: "numeric" })}`;
  const errors = [tasks.error, assignments.error, leaves.error].filter(Boolean);

  return <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6"><div className="w-full space-y-6">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><h1 className="text-2xl font-bold tracking-tight">Mon agenda</h1><p className="mt-1 text-muted-foreground">Retrouvez votre planning, vos tâches, vos missions et vos congés sur une seule semaine.</p></div><div className="flex gap-2"><Button type="button" variant="outline" onClick={() => setWeekStart(weekStartDate())}>Cette semaine</Button><Button type="button" size="icon" variant="outline" aria-label="Semaine précédente" onClick={() => setWeekStart(addDays(weekStart, -7))}><ArrowLeft /></Button><Button type="button" size="icon" variant="outline" aria-label="Semaine suivante" onClick={() => setWeekStart(addDays(weekStart, 7))}><ArrowRight /></Button></div></header>
    <section aria-label="Résumé de la semaine" className="grid gap-4 sm:grid-cols-3"><Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardDescription>Mes tâches quotidiennes</CardDescription><CheckCircle2 className="size-4 text-primary" aria-hidden="true" /></CardHeader><CardContent><p className="text-2xl font-semibold">{tasks.isLoading ? "…" : dailyTasks.length}</p></CardContent></Card><Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardDescription>Missions dans la semaine</CardDescription><ListTodo className="size-4 text-primary" aria-hidden="true" /></CardHeader><CardContent><p className="text-2xl font-semibold">{assignments.isLoading ? "…" : assignedTasks.filter((task) => task.due_date && task.due_date >= weekStart && task.due_date <= weekEnd).length}</p></CardContent></Card><Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardDescription>Congés concernés</CardDescription><CalendarDays className="size-4 text-status-warning" aria-hidden="true" /></CardHeader><CardContent><p className="text-2xl font-semibold">{leaves.isLoading ? "…" : leaveRequests.filter((leave) => leave.start_date <= weekEnd && leave.end_date >= weekStart).length}</p></CardContent></Card></section>
    {errors.map((error, index) => <p key={index} role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">{getQueryErrorMessage(error, "Une partie de l’agenda n’a pas pu être chargée.")}</p>)}
    <Card><CardHeader><CardTitle>{weekLabel}</CardTitle><CardDescription>Horaires récurrents, tâches du jour, échéances et congés.</CardDescription></CardHeader><CardContent className="grid gap-4 xl:grid-cols-2">{dates.map((date) => {
      const weekday = getWeekday(date);
      const schedule = schedules.data?.data.find((item) => item.weekday === weekday && item.is_active);
      const dateTasks = dailyTasks.filter((task) => task.task_date.slice(0, 10) === date);
      const dateAssignments = assignedTasks.filter((task) => task.due_date?.slice(0, 10) === date);
      const dateLeaves = leaveRequests.filter((leave) => leave.start_date <= date && leave.end_date >= date);
      const hasEvents = Boolean(schedule || dateTasks.length || dateAssignments.length || dateLeaves.length);
      return <section key={date} className="space-y-3 rounded-xl border bg-background p-4"><div className="flex items-center justify-between"><h2 className="font-semibold capitalize">{displayDate(date)}</h2><span className="text-xs text-muted-foreground">{hasEvents ? "Activité prévue" : "Rien de prévu"}</span></div>{schedule && <ScheduleItem schedule={schedule} />}{dateTasks.map((task) => <DailyTaskItem key={task.uuid} task={task} />)}{dateAssignments.map((task) => <AssignmentItem key={task.uuid} task={task} />)}{dateLeaves.map((leave) => <LeaveItem key={leave.uuid} leave={leave} />)}{!hasEvents && <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Aucun élément prévu pour cette journée.</p>}</section>;
    })}</CardContent></Card>
    {unscheduledAssignments.length > 0 && <Card><CardHeader><CardTitle>Missions à planifier ou en retard</CardTitle><CardDescription>Ces missions n’ont pas d’échéance dans la semaine ou leur date est passée.</CardDescription></CardHeader><CardContent className="space-y-3">{unscheduledAssignments.map((task) => <AssignmentItem key={task.uuid} task={task} />)}<Button variant="outline" render={<Link href="/employee/dashboard/tasks" />}>Voir toutes mes missions</Button></CardContent></Card>}
  </div></main>;
}
