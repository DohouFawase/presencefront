"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getQueryErrorMessage } from "@/lib/query-error";
import { useGetHrCalendarQuery } from "@/services/admin-api";
import type { HrCalendarEvent } from "@/types/admin";

const weekDays = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

function dateToString(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function monthBounds(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  return { from: `${month}-01`, to: dateToString(new Date(year, monthNumber, 0)) };
}

function currentMonth() {
  return dateToString(new Date()).slice(0, 7);
}

function monthOffset(month: string, offset: number) {
  const [year, monthNumber] = month.split("-").map(Number);
  return dateToString(new Date(year, monthNumber - 1 + offset, 1)).slice(0, 7);
}

function formatLongDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "full", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
}

function eventsOnDate(events: HrCalendarEvent[], date: string) {
  return events.filter((event) => event.start_date <= date && event.end_date >= date);
}

function EventDetails({ event }: { event: HrCalendarEvent }) {
  const leaveStatus = event.status === "pending" ? "En attente" : event.status === "approved" ? "Approuvé" : null;
  return <article className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
    <div className="flex items-start gap-3"><span className={`mt-0.5 flex size-9 items-center justify-center rounded-lg ${event.kind === "hire" ? "bg-status-success text-status-success-foreground" : "bg-primary/10 text-primary"}`}>{event.kind === "hire" ? <UserRound className="size-4" aria-hidden="true" /> : <CalendarDays className="size-4" aria-hidden="true" />}</span><div><p className="font-medium">{event.title} · {event.employee_name}</p><p className="text-sm text-muted-foreground">{event.job_title || "Poste non renseigné"}{event.kind === "leave" ? ` · ${formatLongDate(event.start_date)}${event.end_date !== event.start_date ? ` au ${formatLongDate(event.end_date)}` : ""}` : ""}</p></div></div>
    <div className="flex items-center gap-2 sm:pl-12">{leaveStatus && <span className={`rounded-full px-2.5 py-1 text-xs ${event.status === "pending" ? "bg-status-warning text-status-warning-foreground" : "bg-status-success text-status-success-foreground"}`}>{leaveStatus}</span>}<Button size="sm" variant="outline" render={<Link href={`/admin/dashboard/employees/${encodeURIComponent(event.employee_id)}/edit`} />}>Dossier</Button></div>
  </article>;
}

export default function HrCalendarPage() {
  const [month, setMonth] = useState(currentMonth);
  const [selectedDate, setSelectedDate] = useState(dateToString(new Date()));
  const range = monthBounds(month);
  const calendar = useGetHrCalendarQuery(range);
  const events = calendar.data?.data ?? [];
  const [year, monthNumber] = month.split("-").map(Number);
  const firstDay = new Date(year, monthNumber - 1, 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const gridStart = new Date(year, monthNumber - 1, 1 - offset);
  const gridDates = Array.from({ length: 42 }, (_, index) => {
    const day = new Date(gridStart);
    day.setDate(gridStart.getDate() + index);
    return day;
  });
  const monthLabel = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(new Date(year, monthNumber - 1, 1));
  const dailyEvents = eventsOnDate(events, selectedDate);
  const pendingCount = events.filter((event) => event.kind === "leave" && event.status === "pending").length;
  const approvedCount = events.filter((event) => event.kind === "leave" && event.status === "approved").length;
  const hireCount = events.filter((event) => event.kind === "hire").length;

  function changeMonth(nextMonth: string) {
    setMonth(nextMonth);
    setSelectedDate(`${nextMonth}-01`);
  }

  return <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6"><div className="w-full space-y-6">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><h1 className="text-2xl font-bold tracking-tight">Calendrier RH</h1><p className="mt-1 text-muted-foreground">Visualisez les congés et les dates d’arrivée des employés.</p></div><div className="flex gap-2"><Button type="button" variant="outline" onClick={() => changeMonth(currentMonth())}>Aujourd’hui</Button><Button variant="outline" render={<Link href="/admin/dashboard/leaves" />}>Gérer les congés</Button></div></header>
    <section aria-label="Résumé du mois" className="grid gap-4 sm:grid-cols-3"><Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardDescription>Congés en attente</CardDescription><CalendarDays className="size-4 text-status-warning" aria-hidden="true" /></CardHeader><CardContent><p className="text-2xl font-semibold">{calendar.isLoading ? "…" : pendingCount}</p></CardContent></Card><Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardDescription>Congés approuvés</CardDescription><CalendarDays className="size-4 text-status-success" aria-hidden="true" /></CardHeader><CardContent><p className="text-2xl font-semibold">{calendar.isLoading ? "…" : approvedCount}</p></CardContent></Card><Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardDescription>Arrivées du mois</CardDescription><UserRound className="size-4 text-primary" aria-hidden="true" /></CardHeader><CardContent><p className="text-2xl font-semibold">{calendar.isLoading ? "…" : hireCount}</p></CardContent></Card></section>
    <Card><CardHeader className="flex flex-row items-center justify-between gap-3 border-b"><div><CardTitle className="capitalize">{monthLabel}</CardTitle><CardDescription>Cliquez sur un jour pour afficher son agenda.</CardDescription></div><div className="flex gap-2"><Button type="button" size="icon" variant="outline" aria-label="Mois précédent" onClick={() => changeMonth(monthOffset(month, -1))}><ArrowLeft /></Button><Button type="button" size="icon" variant="outline" aria-label="Mois suivant" onClick={() => changeMonth(monthOffset(month, 1))}><ArrowRight /></Button></div></CardHeader><CardContent className="p-3 sm:p-5">
      {calendar.error && <p role="alert" className="mb-4 rounded-lg border border-destructive/30 p-3 text-sm text-destructive">{getQueryErrorMessage(calendar.error, "Impossible de charger le calendrier RH.")}</p>}
      <div className="grid grid-cols-7 border-l border-t">{weekDays.map((day) => <div key={day} className="border-b border-r bg-muted/50 px-1 py-2 text-center text-xs font-semibold sm:py-3 sm:text-sm">{day}</div>)}{gridDates.map((date) => {
        const dateString = dateToString(date);
        const dayEvents = eventsOnDate(events, dateString);
        const inMonth = date.getMonth() === monthNumber - 1;
        const selected = selectedDate === dateString;
        return <button key={dateString} type="button" aria-pressed={selected} aria-label={`${formatLongDate(dateString)} : ${dayEvents.length} événement(s)`} onClick={() => { setSelectedDate(dateString); if (!inMonth) setMonth(dateString.slice(0, 7)); }} className={`min-h-20 border-b border-r p-1.5 text-left transition-colors hover:bg-muted/70 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-24 sm:p-2 ${selected ? "bg-primary/10 ring-1 ring-inset ring-primary" : "bg-background"} ${inMonth ? "" : "text-muted-foreground/60"}`}><span className={`flex size-7 items-center justify-center rounded-full text-xs font-medium ${dateString === dateToString(new Date()) ? "bg-primary text-primary-foreground" : ""}`}>{date.getDate()}</span><span className="mt-1 flex flex-wrap gap-1">{dayEvents.slice(0, 4).map((event) => <span key={event.id} title={`${event.title} · ${event.employee_name}`} className={`size-2 rounded-full ${event.kind === "hire" ? "bg-status-success" : event.status === "pending" ? "bg-status-warning" : "bg-primary"}`} />)}{dayEvents.length > 4 && <span className="text-[10px] leading-3">+{dayEvents.length - 4}</span>}</span></button>;
      })}</div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground"><span className="flex items-center gap-2"><span className="size-2 rounded-full bg-status-warning" />Congé en attente</span><span className="flex items-center gap-2"><span className="size-2 rounded-full bg-primary" />Congé approuvé</span><span className="flex items-center gap-2"><span className="size-2 rounded-full bg-status-success" />Arrivée</span></div>
    </CardContent></Card>
    <Card><CardHeader><CardTitle className="capitalize">Agenda du {formatLongDate(selectedDate)}</CardTitle><CardDescription>{dailyEvents.length} événement(s) à cette date.</CardDescription></CardHeader><CardContent className="space-y-3">{calendar.isLoading ? <p role="status" className="text-sm text-muted-foreground">Chargement de l’agenda…</p> : dailyEvents.length ? dailyEvents.map((event) => <EventDetails key={`${event.id}-${selectedDate}`} event={event} />) : <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">Aucun congé ni arrivée enregistrée pour cette date.</p>}</CardContent></Card>
  </div></main>;
}
