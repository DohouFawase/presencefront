"use client";

import { useState, type FormEvent } from "react";
import { Building2, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { AdminEmptyTableRow } from "@/components/admin-empty-table-row";
import { AdminPagination } from "@/components/admin-pagination";
import { AdminTableStateRow } from "@/components/admin-table-state-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getQueryErrorMessage } from "@/lib/query-error";
import { useCreateDepartmentMutation, useDeleteDepartmentMutation, useGetDepartmentsQuery, useUpdateDepartmentMutation } from "@/services/admin-api";
import type { Department } from "@/types/admin";

const blank = { name: "", description: "" };

export default function DepartmentsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<Department | null>(null);
  const query = useGetDepartmentsQuery({ page, ...(search.trim() ? { search: search.trim() } : {}) });
  const [createDepartment, createState] = useCreateDepartmentMutation();
  const [updateDepartment, updateState] = useUpdateDepartmentMutation();
  const [deleteDepartment, deleteState] = useDeleteDepartmentMutation();
  const busy = createState.isLoading || updateState.isLoading;

  function resetForm() { setForm(blank); setEditing(null); }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      if (editing) {
        await updateDepartment({ uuid: editing.uuid, changes: form }).unwrap();
        toast.success("Département modifié.");
      } else {
        await createDepartment(form).unwrap();
        toast.success("Département ajouté.");
      }
      resetForm();
    } catch (error) { toast.error(getQueryErrorMessage(error, "Impossible d’enregistrer le département.")); }
  }

  async function remove(department: Department) {
    if (!window.confirm(`Supprimer le département « ${department.name} » ?`)) return;
    try { await deleteDepartment(department.uuid).unwrap(); toast.success("Département supprimé."); }
    catch (error) { toast.error(getQueryErrorMessage(error, "Réaffectez les employés avant de supprimer ce département.")); }
  }

  async function toggleActive(department: Department) {
    try { await updateDepartment({ uuid: department.uuid, changes: { is_active: !department.is_active } }).unwrap(); toast.success(department.is_active ? "Département désactivé." : "Département activé."); }
    catch (error) { toast.error(getQueryErrorMessage(error, "Impossible de modifier le statut.")); }
  }

  return <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6"><div className="w-full space-y-6">
    <header><h1 className="text-2xl font-bold tracking-tight">Départements</h1><p className="mt-1 text-muted-foreground">Organisez les employés par équipe et filtrez vos rapports par service.</p></header>
    <Card><CardHeader className="border-b"><CardTitle>{editing ? "Modifier le département" : "Ajouter un département"}</CardTitle><CardDescription>Un département actif peut être affecté à plusieurs employés.</CardDescription></CardHeader><CardContent className="p-4 md:p-6"><form className="grid gap-4 sm:grid-cols-2" onSubmit={(event) => void save(event)}>
      <div className="space-y-2"><label htmlFor="department-name" className="text-sm font-medium">Nom</label><Input id="department-name" required maxLength={255} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></div>
      <div className="space-y-2"><label htmlFor="department-description" className="text-sm font-medium">Description</label><Input id="department-description" maxLength={5000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></div>
      <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={busy}>{busy ? "Enregistrement…" : editing ? "Enregistrer" : <><Plus aria-hidden="true" />Ajouter</>}</Button>{editing && <Button type="button" variant="outline" onClick={resetForm}><X aria-hidden="true" />Annuler</Button>}</div>
    </form></CardContent></Card>
    <Card><CardHeader className="border-b"><CardTitle>Liste des départements</CardTitle><div className="pt-3"><Input aria-label="Rechercher un département" placeholder="Nom du département" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></div></CardHeader><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead className="pl-5">Département</TableHead><TableHead>Employés</TableHead><TableHead>Statut</TableHead><TableHead className="pr-5 text-right">Actions</TableHead></TableRow></TableHeader><TableBody>
      {query.error ? <AdminTableStateRow colSpan={4} error={getQueryErrorMessage(query.error, "Impossible de charger les départements.")} /> : query.isLoading ? <AdminTableStateRow colSpan={4} loading /> : query.data?.data.length ? query.data.data.map((item) => <TableRow key={item.uuid}><TableCell className="pl-5"><p className="font-medium">{item.name}</p>{item.description && <p className="text-xs text-muted-foreground">{item.description}</p>}</TableCell><TableCell>{item.employees_count ?? 0}</TableCell><TableCell><Badge variant={item.is_active ? "success" : "secondary"}>{item.is_active ? "Actif" : "Inactif"}</Badge></TableCell><TableCell className="pr-5"><div className="flex justify-end gap-2"><Button size="sm" variant="outline" onClick={() => { setEditing(item); setForm({ name: item.name, description: item.description ?? "" }); }}><Pencil aria-hidden="true" />Modifier</Button><Button size="sm" variant="outline" onClick={() => void toggleActive(item)}>{item.is_active ? "Désactiver" : "Activer"}</Button><Button size="icon-sm" variant="destructive" aria-label={`Supprimer ${item.name}`} disabled={deleteState.isLoading} onClick={() => void remove(item)}><Trash2 aria-hidden="true" /></Button></div></TableCell></TableRow>) : <AdminEmptyTableRow colSpan={4} icon={Building2} title="Aucun département" description="Ajoutez un département pour classer les employés." />}
    </TableBody></Table>{query.data && <AdminPagination meta={query.data.meta} onPageChange={setPage} />}</CardContent></Card>
  </div></main>;
}
