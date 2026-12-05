"use client";

import { useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { AdminPagination } from "@/components/admin-pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getQueryErrorMessage } from "@/lib/query-error";
import { useApplyScheduleTemplateMutation, useCreateScheduleTemplateMutation, useDeleteScheduleTemplateMutation, useGetDepartmentsQuery, useGetEmployeesQuery, useGetScheduleTemplatesQuery, useGetWorkSitesQuery, useUpdateScheduleTemplateMutation } from "@/services/admin-api";
import type { WorkScheduleTemplate } from "@/types/admin";

const days = [{ id: 1, name: "Lun" }, { id: 2, name: "Mar" }, { id: 3, name: "Mer" }, { id: 4, name: "Jeu" }, { id: 5, name: "Ven" }];
const blank = { name: "", description: "", work_site_id: "", start_time: "08:30", end_time: "18:00", grace_period_minutes: "15" };

export default function ScheduleTemplatesPage() {
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(blank);
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [editing, setEditing] = useState<WorkScheduleTemplate | null>(null);
  const [templateId, setTemplateId] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const templates = useGetScheduleTemplatesQuery({ page });
  const sites = useGetWorkSitesQuery(1);
  const departments = useGetDepartmentsQuery({ page: 1, status: "active" });
  const employees = useGetEmployeesQuery({ page: 1, status: "active", ...(employeeSearch.trim() ? { search: employeeSearch.trim() } : {}) });
  const [createTemplate, createState] = useCreateScheduleTemplateMutation();
  const [updateTemplate, updateState] = useUpdateScheduleTemplateMutation();
  const [deleteTemplate, deleteState] = useDeleteScheduleTemplateMutation();
  const [applyTemplate, applyState] = useApplyScheduleTemplateMutation();
  const activeSites = sites.data?.data.filter((site) => site.is_active) ?? [];
  const busy = createState.isLoading || updateState.isLoading;

  function reset() { setForm(blank); setWeekdays([1, 2, 3, 4, 5]); setEditing(null); }
  function edit(item: WorkScheduleTemplate) {
    setEditing(item);
    setForm({ name: item.name, description: item.description ?? "", work_site_id: item.work_site_id, start_time: item.start_time.slice(0, 5), end_time: item.end_time.slice(0, 5), grace_period_minutes: String(item.grace_period_minutes) });
    setWeekdays(item.weekdays);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!form.name.trim() || !form.work_site_id || !form.start_time || !form.end_time) {
      toast.error("Renseignez le nom, le site et les heures du modèle.");
      return;
    }
    if (form.end_time <= form.start_time) {
      toast.error("L’heure de départ doit être après l’heure d’arrivée.");
      return;
    }
    const grace = Number(form.grace_period_minutes);
    if (!Number.isInteger(grace) || grace < 0 || grace > 180) {
      toast.error("La marge doit être comprise entre 0 et 180 minutes.");
      return;
    }
    if (!weekdays.length) { toast.error("Choisissez au moins un jour travaillé."); return; }
    const payload = { ...form, description: form.description || null, weekdays, grace_period_minutes: grace };
    try {
      if (editing) { await updateTemplate({ uuid: editing.uuid, changes: payload }).unwrap(); toast.success("Modèle mis à jour."); }
      else { const created = await createTemplate(payload).unwrap(); setTemplateId(created.uuid); toast.success("Modèle ajouté."); }
      reset();
    } catch (error) { toast.error(getQueryErrorMessage(error, "Impossible d’enregistrer ce modèle.")); }
  }

  async function apply() {
    if (!templateId || Boolean(employeeId) === Boolean(departmentId)) { toast.error("Choisissez un modèle et une seule cible."); return; }
    try {
      const result = await applyTemplate({ uuid: templateId, ...(employeeId ? { employee_id: employeeId } : { department_id: departmentId }) }).unwrap();
      toast.success(result.message);
    } catch (error) { toast.error(getQueryErrorMessage(error, "Impossible d’appliquer ce modèle.")); }
  }

  async function remove(item: WorkScheduleTemplate) {
    if (!window.confirm(`Supprimer le modèle « ${item.name} » ?`)) return;
    try { await deleteTemplate(item.uuid).unwrap(); toast.success("Modèle supprimé."); }
    catch (error) { toast.error(getQueryErrorMessage(error, "Impossible de supprimer ce modèle.")); }
  }

  return <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6"><div className="w-full space-y-6">
    <header><h1 className="text-2xl font-bold tracking-tight">Modèles d’emplois du temps</h1><p className="mt-1 text-muted-foreground">Créez des horaires réutilisables et appliquez-les à un employé ou à tout un département.</p></header>
    <Card><CardHeader className="border-b"><CardTitle>{editing ? "Modifier le modèle" : "Créer un modèle"}</CardTitle><CardDescription>Les horaires appliqués remplacent le planning hebdomadaire actuel des employés ciblés.</CardDescription></CardHeader><CardContent className="p-4 md:p-6"><form className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" onSubmit={(event) => void save(event)}>
      <div className="space-y-2"><label className="text-sm font-medium" htmlFor="template-name">Nom</label><Input id="template-name" required maxLength={255} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></div>
      <div className="space-y-2"><label className="text-sm font-medium" htmlFor="template-description">Description</label><Input id="template-description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></div>
      <div className="space-y-2"><label className="text-sm font-medium" htmlFor="template-site">Site</label><select id="template-site" required value={form.work_site_id} onChange={(event) => setForm({ ...form, work_site_id: event.target.value })} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"><option value="">Choisir un site</option>{activeSites.map((site) => <option key={site.uuid} value={site.uuid}>{site.name}</option>)}</select>{sites.isLoading && <p className="text-xs text-muted-foreground">Chargement des sites…</p>}{sites.error && <p role="alert" className="text-xs text-destructive">{getQueryErrorMessage(sites.error, "Impossible de charger les sites.")}</p>}{!sites.isLoading && !sites.error && activeSites.length === 0 && <p className="text-xs text-destructive">Aucun site actif. Activez ou créez un site avant d’enregistrer un modèle.</p>}</div>
      <div className="space-y-2"><label className="text-sm font-medium" htmlFor="template-start">Arrivée</label><Input id="template-start" required type="time" value={form.start_time} onChange={(event) => setForm({ ...form, start_time: event.target.value })} /></div>
      <div className="space-y-2"><label className="text-sm font-medium" htmlFor="template-end">Départ</label><Input id="template-end" required type="time" value={form.end_time} onChange={(event) => setForm({ ...form, end_time: event.target.value })} /></div>
      <div className="space-y-2"><label className="text-sm font-medium" htmlFor="template-grace">Marge (minutes)</label><Input id="template-grace" required type="number" min={0} max={180} value={form.grace_period_minutes} onChange={(event) => setForm({ ...form, grace_period_minutes: event.target.value })} /></div>
      <fieldset className="space-y-2 sm:col-span-2 lg:col-span-3"><legend className="text-sm font-medium">Jours travaillés</legend><div className="flex flex-wrap gap-2">{days.map((day) => <label key={day.id} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"><input type="checkbox" checked={weekdays.includes(day.id)} onChange={() => setWeekdays((current) => current.includes(day.id) ? current.filter((d) => d !== day.id) : [...current, day.id].sort())} />{day.name}</label>)}</div></fieldset>
      <div className="flex gap-2 sm:col-span-2 lg:col-span-3"><Button type="submit" disabled={busy || sites.isLoading || activeSites.length === 0}>{busy ? "Enregistrement…" : editing ? "Enregistrer les changements" : <><Plus aria-hidden="true" />Créer le modèle</>}</Button>{editing && <Button type="button" variant="outline" onClick={reset}><X aria-hidden="true" />Annuler</Button>}</div>
    </form></CardContent></Card>
    <Card><CardHeader><CardTitle>Appliquer un modèle</CardTitle><CardDescription>L’affectation met à jour les jours actifs de la cible.</CardDescription></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2">
      {templates.error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{getQueryErrorMessage(templates.error, "Impossible de charger les modèles.")}</p>}
      {departments.error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{getQueryErrorMessage(departments.error, "Impossible de charger les départements.")}</p>}
      {employees.error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{getQueryErrorMessage(employees.error, "Impossible de charger les employés.")}</p>}
      <select aria-label="Modèle à appliquer" value={templateId} onChange={(event) => setTemplateId(event.target.value)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="">Choisir un modèle</option>{templates.data?.data.filter((item) => item.is_active).map((item) => <option key={item.uuid} value={item.uuid}>{item.name}</option>)}</select>
      <Input aria-label="Rechercher un employé" placeholder="Nom ou e-mail d’un employé" value={employeeSearch} onChange={(event) => { setEmployeeSearch(event.target.value); setEmployeeId(""); }} />
      <select aria-label="Employé destinataire" value={employeeId} onChange={(event) => { setEmployeeId(event.target.value); if (event.target.value) setDepartmentId(""); }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="">Appliquer à un employé…</option>{employees.data?.data.map((item) => <option key={item.uuid} value={item.uuid}>{item.name} {item.last_name}</option>)}</select>
      <select aria-label="Département destinataire" value={departmentId} onChange={(event) => { setDepartmentId(event.target.value); if (event.target.value) setEmployeeId(""); }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="">Ou à un département…</option>{departments.data?.data.map((item) => <option key={item.uuid} value={item.uuid}>{item.name}</option>)}</select>
      <Button type="button" disabled={applyState.isLoading || !templateId || (!employeeId && !departmentId)} onClick={() => void apply()} className="sm:col-span-2">{applyState.isLoading ? "Application…" : "Appliquer le planning"}</Button>
      {(!templateId || (!employeeId && !departmentId)) && <p className="text-xs text-muted-foreground sm:col-span-2">Sélectionnez un modèle et un employé ou un département pour activer le bouton.</p>}
    </CardContent></Card>
    <Card><CardHeader><CardTitle>Modèles enregistrés</CardTitle></CardHeader><CardContent className="space-y-3">{templates.error ? <p role="alert" className="text-sm text-destructive">{getQueryErrorMessage(templates.error, "Impossible de charger les modèles.")}</p> : templates.isLoading ? <p className="text-sm text-muted-foreground">Chargement…</p> : templates.data?.data.length ? templates.data.data.map((item) => <div key={item.uuid} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"><div><p className="font-medium">{item.name} <Badge variant={item.is_active ? "success" : "secondary"}>{item.is_active ? "Actif" : "Inactif"}</Badge></p><p className="text-sm text-muted-foreground">{item.work_site?.name} · {item.weekdays.map((d) => days.find((day) => day.id === d)?.name).join(", ")} · {item.start_time.slice(0, 5)}–{item.end_time.slice(0, 5)} · marge {item.grace_period_minutes} min</p></div><div className="flex gap-2"><Button type="button" variant="outline" size="sm" onClick={() => edit(item)}><Pencil aria-hidden="true" />Modifier</Button><Button type="button" variant="destructive" size="icon-sm" aria-label={`Supprimer ${item.name}`} disabled={deleteState.isLoading} onClick={() => void remove(item)}><Trash2 aria-hidden="true" /></Button></div></div>) : <p className="text-sm text-muted-foreground">Aucun modèle enregistré.</p>}{templates.data && <AdminPagination meta={templates.data.meta} onPageChange={setPage} />}</CardContent></Card>
  </div></main>;
}
