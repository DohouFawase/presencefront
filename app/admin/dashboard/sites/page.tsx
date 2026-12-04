"use client";

import { useState, type FormEvent } from "react";
import { MapPin, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { AdminEmptyTableRow } from "@/components/admin-empty-table-row";
import { AdminPagination } from "@/components/admin-pagination";
import { AdminTableStateRow } from "@/components/admin-table-state-row";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getQueryErrorMessage } from "@/lib/query-error";
import { Input } from "@/components/ui/input";
import { useCreateWorkSiteMutation, useDeleteWorkSiteMutation, useGetWorkSitesQuery, useUpdateWorkSiteMutation } from "@/services/admin-api";

const emptySite = { name: "", address: "", latitude: "", longitude: "", radius_meters: "200", timezone: "Africa/Porto-Novo" };

export default function SitesPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [siteForm, setSiteForm] = useState(emptySite);
  const [editingSiteId, setEditingSiteId] = useState<string | null>(null);
  const [createSite, { isLoading: isCreating }] = useCreateWorkSiteMutation();
  const [updateSite, { isLoading: isUpdating }] = useUpdateWorkSiteMutation();
  const [deleteSite, { isLoading: isDeleting }] = useDeleteWorkSiteMutation();
  const { data: sitePage, isLoading, error } = useGetWorkSitesQuery({
    page,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(status ? { status: status as "active" | "inactive" } : {}),
  });
  const errorMessage = error
    ? getQueryErrorMessage(error, "Impossible de charger les sites.")
    : undefined;

  async function submitSite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const payload = {
        name: siteForm.name.trim(),
        address: siteForm.address.trim() || null,
        latitude: Number(siteForm.latitude),
        longitude: Number(siteForm.longitude),
        radius_meters: Number(siteForm.radius_meters),
        timezone: siteForm.timezone.trim(),
      };
      if (editingSiteId) {
        await updateSite({ uuid: editingSiteId, changes: payload }).unwrap();
        toast.success("Le site a été modifié.");
      } else {
        await createSite({ ...payload, is_active: true }).unwrap();
        toast.success("Le site a été ajouté.");
      }
      cancelEdit();
    } catch (saveError) {
      toast.error(getQueryErrorMessage(saveError, "Impossible d’enregistrer ce site."));
    }
  }

  function beginEdit(site: NonNullable<typeof sitePage>["data"][number]) {
    setEditingSiteId(site.uuid);
    setSiteForm({
      name: site.name,
      address: site.address ?? "",
      latitude: String(site.latitude),
      longitude: String(site.longitude),
      radius_meters: String(site.radius_meters),
      timezone: site.timezone,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
      setSiteForm(emptySite);
      setEditingSiteId(null);
  }

  async function removeSite(uuid: string) {
    if (!window.confirm("Voulez-vous vraiment supprimer ce site ? Cette action est définitive.")) return;
    try {
      await deleteSite(uuid).unwrap();
      toast.success("Le site a été supprimé.");
    } catch (deleteError) {
      toast.error(getQueryErrorMessage(deleteError, "Impossible de supprimer ce site. Vérifiez qu’aucun horaire ne lui est associé."));
    }
  }

  return (
    <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6">
      <div className="w-full space-y-6">
        <header>
          <h2 className="text-2xl font-bold tracking-tight">Sites de travail</h2>
          <p className="mt-1 text-muted-foreground">
            Consultez les sites et leurs zones de pointage.
          </p>
        </header>

        <Card>
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2">{editingSiteId ? <Pencil className="size-5" aria-hidden="true" /> : <Plus className="size-5" aria-hidden="true" />}{editingSiteId ? "Modifier le site" : "Ajouter un site"}</CardTitle>
            <CardDescription>Renseignez sa position pour autoriser le pointage dans le périmètre du site.</CardDescription>
          </CardHeader>
          <CardContent className="p-4 md:p-6">
            <form className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" onSubmit={(event) => void submitSite(event)}>
              <div className="space-y-2"><label htmlFor="site-name" className="text-sm font-medium">Nom du site</label><Input id="site-name" required maxLength={255} value={siteForm.name} onChange={(event) => setSiteForm({ ...siteForm, name: event.target.value })} /></div>
              <div className="space-y-2"><label htmlFor="site-address" className="text-sm font-medium">Adresse</label><Input id="site-address" value={siteForm.address} onChange={(event) => setSiteForm({ ...siteForm, address: event.target.value })} /></div>
              <div className="space-y-2"><label htmlFor="site-timezone" className="text-sm font-medium">Fuseau horaire</label><Input id="site-timezone" required value={siteForm.timezone} onChange={(event) => setSiteForm({ ...siteForm, timezone: event.target.value })} /></div>
              <div className="space-y-2"><label htmlFor="site-latitude" className="text-sm font-medium">Latitude</label><Input id="site-latitude" required type="number" step="any" min={-90} max={90} value={siteForm.latitude} onChange={(event) => setSiteForm({ ...siteForm, latitude: event.target.value })} /></div>
              <div className="space-y-2"><label htmlFor="site-longitude" className="text-sm font-medium">Longitude</label><Input id="site-longitude" required type="number" step="any" min={-180} max={180} value={siteForm.longitude} onChange={(event) => setSiteForm({ ...siteForm, longitude: event.target.value })} /></div>
              <div className="space-y-2"><label htmlFor="site-radius" className="text-sm font-medium">Rayon de pointage (mètres)</label><Input id="site-radius" required type="number" min={1} max={10000} value={siteForm.radius_meters} onChange={(event) => setSiteForm({ ...siteForm, radius_meters: event.target.value })} /></div>
              <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-3"><Button type="submit" disabled={isCreating || isUpdating}>{isCreating || isUpdating ? "Enregistrement…" : editingSiteId ? "Enregistrer les modifications" : "Ajouter le site"}</Button>{editingSiteId && <Button type="button" variant="outline" onClick={cancelEdit}><X aria-hidden="true" />Annuler</Button>}</div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b">
            <CardTitle>Liste des sites</CardTitle>
            <CardDescription>
              {sitePage?.meta.total ?? 0} site
              {(sitePage?.meta.total ?? 0) === 1 ? "" : "s"} enregistré
              {(sitePage?.meta.total ?? 0) === 1 ? "" : "s"}.
            </CardDescription>
            <div className="grid gap-3 pt-3 sm:grid-cols-[minmax(220px,1fr)_minmax(160px,0.5fr)]">
              <Input aria-label="Rechercher un site" placeholder="Nom ou adresse du site" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
              <select aria-label="Filtrer les sites par statut" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm">
                <option value="">Tous les statuts</option><option value="active">Actifs</option><option value="inactive">Inactifs</option>
              </select>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table className="min-w-180">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Nom du site</TableHead>
                  <TableHead>Adresse</TableHead>
                  <TableHead>Rayon de pointage</TableHead>
                  <TableHead>Fuseau horaire</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="pr-5 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {errorMessage ? (
                  <AdminTableStateRow colSpan={6} error={errorMessage} />
                ) : isLoading ? (
                  <AdminTableStateRow colSpan={6} loading />
                ) : sitePage?.data.length ? (
                  sitePage.data.map((site) => (
                    <TableRow key={site.uuid}>
                      <TableCell className="pl-5 font-medium">
                        {site.name}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {site.address || "—"}
                      </TableCell>
                      <TableCell>{site.radius_meters} m</TableCell>
                      <TableCell>{site.timezone}</TableCell>
                      <TableCell>
                        <Badge
                          variant={site.is_active ? "success" : "secondary"}
                          className="gap-1.5 px-2.5 py-1"
                        >
                          <span
                            className="size-1.5 rounded-full bg-current"
                            aria-hidden="true"
                          />
                          {site.is_active ? "Actif" : "Inactif"}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-5">
                        <div className="flex justify-end gap-2">
                          <Button type="button" size="sm" variant="outline" onClick={() => beginEdit(site)} aria-label={`Modifier ${site.name}`}><Pencil aria-hidden="true" />Modifier</Button>
                          <Button type="button" size="icon-sm" variant="destructive" disabled={isDeleting} onClick={() => void removeSite(site.uuid)} aria-label={`Supprimer ${site.name}`}><Trash2 aria-hidden="true" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <AdminEmptyTableRow
                    colSpan={6}
                    icon={MapPin}
                    title="Aucun site enregistré"
                    description="Les sites de l’entreprise apparaîtront ici lorsqu’ils seront chargés."
                  />
                )}
              </TableBody>
            </Table>
            {sitePage && (
              <AdminPagination meta={sitePage.meta} onPageChange={setPage} />
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
