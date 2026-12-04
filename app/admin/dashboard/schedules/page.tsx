"use client";

import { useState } from "react";
import { CalendarDays, Clock3, Save } from "lucide-react";
import { toast } from "sonner";

import { AdminPagination } from "@/components/admin-pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getQueryErrorMessage } from "@/lib/query-error";
import {
  useGetWorkSchedulePlansQuery,
  useGetWorkSitesQuery,
  useUpdateWorkSchedulePlanMutation,
} from "@/services/admin-api";
import type { WorkSchedulePlan } from "@/types/admin";

const weekdays = [
  { value: 1, label: "Lundi", short: "Lun." },
  { value: 2, label: "Mardi", short: "Mar." },
  { value: 3, label: "Mercredi", short: "Mer." },
  { value: 4, label: "Jeudi", short: "Jeu." },
  { value: 5, label: "Vendredi", short: "Ven." },
];

function EmployeeScheduleCard({
  employee,
  sites,
}: {
  employee: WorkSchedulePlan;
  sites: Array<{ uuid: string; name: string }>;
}) {
  const activeSchedules = employee.work_schedules.filter((schedule) => schedule.is_active);
  const initialDays = activeSchedules.map((schedule) => schedule.weekday).sort();
  const initialSite =
    activeSchedules[0]?.work_site_id ??
    employee.work_schedules[0]?.work_site_id ??
    sites[0]?.uuid ??
    "";
  const initialStart = activeSchedules[0]?.start_time?.slice(0, 5) ?? "08:30";
  const initialEnd = activeSchedules[0]?.end_time?.slice(0, 5) ?? "18:00";
  const initialGrace = activeSchedules[0]?.grace_period_minutes ?? 15;
  const [selectedDays, setSelectedDays] = useState(initialDays);
  const [savedDays, setSavedDays] = useState(initialDays);
  const [workSiteId, setWorkSiteId] = useState(initialSite);
  const [savedWorkSiteId, setSavedWorkSiteId] = useState(initialSite);
  const [startTime, setStartTime] = useState(initialStart);
  const [endTime, setEndTime] = useState(initialEnd);
  const [gracePeriod, setGracePeriod] = useState(initialGrace);
  const [savedHours, setSavedHours] = useState(`${initialStart},${initialEnd},${initialGrace}`);
  const [updatePlan, { isLoading }] = useUpdateWorkSchedulePlanMutation();
  const hasChanges =
    [...selectedDays].sort().join(",") !== [...savedDays].sort().join(",") ||
    workSiteId !== savedWorkSiteId || `${startTime},${endTime},${gracePeriod}` !== savedHours;

  function toggleWeekday(day: number) {
    setSelectedDays((current) =>
      current.includes(day)
        ? current.filter((value) => value !== day)
        : [...current, day].sort(),
    );
  }

  async function savePlan() {
    try {
      await updatePlan({
        uuid: employee.uuid,
        changes: { work_site_id: workSiteId, weekdays: [...selectedDays].sort(), start_time: startTime, end_time: endTime, grace_period_minutes: gracePeriod },
      }).unwrap();
      setSavedDays([...selectedDays].sort());
      setSavedWorkSiteId(workSiteId);
      setSavedHours(`${startTime},${endTime},${gracePeriod}`);
      toast.success(`Les jours de travail de ${employee.name} ont été enregistrés.`);
    } catch (error) {
      toast.error(getQueryErrorMessage(error, "Impossible d’enregistrer ces horaires."));
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 border-b sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle>{employee.name} {employee.last_name}</CardTitle>
          <CardDescription>
            {selectedDays.length} jour{selectedDays.length === 1 ? "" : "s"} prévu{selectedDays.length === 1 ? "" : "s"} cette semaine
          </CardDescription>
        </div>
        <Badge variant={selectedDays.length ? "success" : "secondary"}>
          {selectedDays.length ? "Planning actif" : "Aucun jour choisi"}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-5 pt-5">
        <div className="space-y-2">
          <label htmlFor={`schedule-site-${employee.uuid}`} className="text-sm font-medium">Site de travail</label>
          <select
            id={`schedule-site-${employee.uuid}`}
            value={workSiteId}
            onChange={(event) => setWorkSiteId(event.target.value)}
            disabled={!sites.length || isLoading}
            className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 sm:max-w-md"
          >
            {sites.map((site) => <option key={site.uuid} value={site.uuid}>{site.name}</option>)}
          </select>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Jours travaillés</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {weekdays.map((day) => {
              const checked = selectedDays.includes(day.value);
              return (
                <label
                  key={day.value}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm transition-colors ${checked ? "border-primary bg-primary/5 font-medium text-primary" : "bg-background text-muted-foreground hover:bg-muted/50"}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={isLoading}
                    onChange={() => toggleWeekday(day.value)}
                    className="size-4 accent-primary"
                  />
                  <span className="sm:hidden">{day.label}</span>
                  <span className="hidden sm:inline">{day.short}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="grid gap-3 border-t pt-4 sm:grid-cols-3">
          <div className="space-y-2"><label htmlFor={`start-${employee.uuid}`} className="text-sm font-medium">Heure d’arrivée</label><Input id={`start-${employee.uuid}`} type="time" value={startTime} disabled={isLoading} onChange={(event) => setStartTime(event.target.value)} /></div>
          <div className="space-y-2"><label htmlFor={`end-${employee.uuid}`} className="text-sm font-medium">Heure de départ</label><Input id={`end-${employee.uuid}`} type="time" value={endTime} disabled={isLoading} onChange={(event) => setEndTime(event.target.value)} /></div>
          <div className="space-y-2"><label htmlFor={`grace-${employee.uuid}`} className="text-sm font-medium">Marge de retard (minutes)</label><Input id={`grace-${employee.uuid}`} type="number" min={0} max={180} value={gracePeriod} disabled={isLoading} onChange={(event) => setGracePeriod(Number(event.target.value))} /></div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><Clock3 className="size-4" aria-hidden="true" />{startTime} – {endTime}</span>
            <span>Marge : {gracePeriod} min</span>
          </div>
          <Button type="button" disabled={!hasChanges || isLoading || !workSiteId || !selectedDays.length} onClick={() => void savePlan()}>
            <Save aria-hidden="true" />
            {isLoading ? "Enregistrement…" : "Enregistrer le planning"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function SchedulesPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [siteFilter, setSiteFilter] = useState("");
  const [weekdayFilter, setWeekdayFilter] = useState("");
  const plans = useGetWorkSchedulePlansQuery({
    page,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(siteFilter ? { work_site_id: siteFilter } : {}),
    ...(weekdayFilter ? { weekday: Number(weekdayFilter) } : {}),
  });
  const sites = useGetWorkSitesQuery(1);
  const activeSites = sites.data?.data.filter((site) => site.is_active) ?? [];
  const error = plans.error ?? sites.error;
  const errorMessage = error
    ? getQueryErrorMessage(error, "Impossible de charger les horaires.")
    : undefined;

  return (
    <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6">
      <div className="w-full space-y-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight">Horaires par employé</h1>
          <p className="mt-1 max-w-3xl text-muted-foreground">
            Définissez pour chaque employé ses jours, son site, ses heures et la marge avant le passage en retard.
          </p>
        </header>

        <Card>
          <CardHeader className="flex flex-row items-start gap-3 border-b">
            <CalendarDays className="mt-0.5 size-5 text-primary" aria-hidden="true" />
            <div>
              <CardTitle>Planning hebdomadaire</CardTitle>
              <CardDescription>
                Choisissez un à cinq jours selon le planning de chaque employé. Les jours non sélectionnés n’attendent aucun pointage.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 p-4 md:p-6">
            <section aria-label="Filtres des horaires" className="grid gap-3 rounded-xl border bg-muted/20 p-4 md:grid-cols-[minmax(220px,1fr)_minmax(180px,0.7fr)_minmax(160px,0.6fr)_auto] md:items-end">
              <div className="space-y-2">
                <label htmlFor="schedule-search" className="text-sm font-medium">Rechercher un employé</label>
                <Input
                  id="schedule-search"
                  type="search"
                  value={search}
                  onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                  placeholder="Nom, prénom ou e-mail"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="schedule-site-filter" className="text-sm font-medium">Site</label>
                <select id="schedule-site-filter" value={siteFilter} onChange={(event) => { setSiteFilter(event.target.value); setPage(1); }} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm">
                  <option value="">Tous les sites</option>
                  {activeSites.map((site) => <option key={site.uuid} value={site.uuid}>{site.name}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label htmlFor="schedule-weekday-filter" className="text-sm font-medium">Jour travaillé</label>
                <select id="schedule-weekday-filter" value={weekdayFilter} onChange={(event) => { setWeekdayFilter(event.target.value); setPage(1); }} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm">
                  <option value="">Tous les jours</option>
                  {weekdays.map((day) => <option key={day.value} value={day.value}>{day.label}</option>)}
                </select>
              </div>
              <Button type="button" variant="outline" disabled={!search && !siteFilter && !weekdayFilter} onClick={() => { setSearch(""); setSiteFilter(""); setWeekdayFilter(""); setPage(1); }}>
                Effacer les filtres
              </Button>
            </section>

            {errorMessage ? (
              <p role="alert" className="rounded-lg border bg-background p-4 text-sm text-destructive">{errorMessage}</p>
            ) : plans.isLoading || sites.isLoading ? (
              <p role="status" className="rounded-lg border bg-background p-4 text-center text-sm text-muted-foreground">Chargement des horaires…</p>
            ) : plans.data?.data.length ? (
              plans.data.data.map((employee) => (
                <EmployeeScheduleCard key={employee.uuid} employee={employee} sites={activeSites} />
              ))
            ) : (
              <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                Aucun employé actif à planifier.
              </p>
            )}
            {plans.data && (
              <AdminPagination meta={plans.data.meta} onPageChange={setPage} />
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
