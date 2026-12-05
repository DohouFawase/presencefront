"use client";

import { useState } from "react";
import Link from "next/link";
import { KeyRound, QrCode, Search, UserPlus, UsersRound } from "lucide-react";
import { toast } from "sonner";

import { AdminPagination } from "@/components/admin-pagination";
import { EmployeeBadgeCard } from "@/components/employee-badge-card";
import { AdminTableStateRow } from "@/components/admin-table-state-row";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getQueryErrorMessage } from "@/lib/query-error";
import { useAppSelector } from "@/hooks/redux";
import {
  useActivateEmployeeMutation,
  useDeactivateEmployeeMutation,
  useGetDepartmentsQuery,
  useGetEmployeesQuery,
  useGetHrUsersQuery,
  useIssueEmployeeBadgeMutation,
  useSetEmployeeRoleMutation,
} from "@/services/admin-api";
import type { Employee } from "@/types/admin";

const EMPTY_EMPLOYEES: Employee[] = [];

type BadgeIssueResult =
  | { success: true; badgeQrPayload: string }
  | { success: false; message: string };

function formatLastLogin(value: string | null) {
  if (!value) {
    return "Jamais";
  }

  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function EmployeesPage() {
  const currentUser = useAppSelector((state) => state.auth.user);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const { data: departments } = useGetDepartmentsQuery({ page: 1 });
  const { data: hrUsers } = useGetHrUsersQuery(undefined, { skip: currentUser?.role !== "admin" });
  const {
    data: employeePage,
    isLoading,
    error,
  } = useGetEmployeesQuery({
    page,
    ...(query.trim() ? { search: query.trim() } : {}),
    ...(statusFilter ? { status: statusFilter as "active" | "inactive" } : {}),
    ...(departmentFilter ? { department_id: departmentFilter } : {}),
  });
  const [issueEmployeeBadge, { isLoading: isIssuingBadge }] =
    useIssueEmployeeBadgeMutation();
  const [deactivateEmployee, { isLoading: isDeactivating }] =
    useDeactivateEmployeeMutation();
  const [activateEmployee, { isLoading: isActivating }] =
    useActivateEmployeeMutation();
  const [setEmployeeRole, { isLoading: isChangingRole }] = useSetEmployeeRoleMutation();
  const [badgeCard, setBadgeCard] = useState<{
    employee: Employee;
    badgeQrPayload: string;
  } | null>(null);
  const employees = employeePage?.data ?? EMPTY_EMPLOYEES;
  const mutationPending = isDeactivating || isActivating || isIssuingBadge || isChangingRole;

  const filteredEmployees = employees;

  async function grantHrAccess(employee: Employee) {
    if (!employee.department_id) {
      toast.error("Affectez d’abord cet utilisateur au département Ressources humaines.");
      return;
    }
    if (!window.confirm(`Donner l’accès RH à ${employee.name} ${employee.last_name} pour le département « ${employee.department?.name ?? "—"} » ?`)) return;
    try {
      await setEmployeeRole({ uuid: employee.uuid, role: "hr", department_id: employee.department_id }).unwrap();
      toast.success("Accès RH activé. Cette personne devra se reconnecter.");
    } catch (error) {
      toast.error(getQueryErrorMessage(error, "Impossible d’activer l’accès RH."));
    }
  }

  async function revokeHrAccess(hrUser: Employee) {
    if (!hrUser.department_id || !window.confirm(`Retirer l’accès RH à ${hrUser.name} ${hrUser.last_name} ?`)) return;
    try {
      await setEmployeeRole({ uuid: hrUser.uuid, role: "employee", department_id: hrUser.department_id }).unwrap();
      toast.success("Accès RH retiré. Le compte est redevenu un compte employé.");
    } catch (error) {
      toast.error(getQueryErrorMessage(error, "Impossible de retirer l’accès RH."));
    }
  }

  async function requestEmployeeBadge(
    uuid: string,
  ): Promise<BadgeIssueResult> {
    try {
      const credential = await issueEmployeeBadge(uuid).unwrap();

      if (!credential.badge_qr_payload) {
        return {
          success: false,
          message: "L’API n’a pas retourné le code QR du badge.",
        };
      }

      return {
        success: true,
        badgeQrPayload: credential.badge_qr_payload,
      };
    } catch (mutationError) {
      return {
        success: false,
        message: getQueryErrorMessage(
          mutationError,
          "Impossible d’émettre le badge QR.",
        ),
      };
    }
  }

  async function changeEmployeeStatus(employee: Employee) {
    try {
      if (employee.is_active) {
        await deactivateEmployee(employee.uuid).unwrap();
        toast.success("L’employé a été désactivé.");
      } else {
        await activateEmployee(employee.uuid).unwrap();
        toast.success("L’employé a été réactivé.");
      }
    } catch (mutationError) {
      toast.error(
        getQueryErrorMessage(
          mutationError,
          "Impossible de modifier le statut de l’employé.",
        ),
      );
    }
  }

  async function regenerateEmployeeBadge(employee: Employee) {
    const result = await requestEmployeeBadge(employee.uuid);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    setBadgeCard({
      employee,
      badgeQrPayload: result.badgeQrPayload,
    });
    toast.success("Nouveau badge QR envoyé par e-mail; l’ancien code est révoqué.");
  }

  const errorMessage = error
    ? getQueryErrorMessage(error, "Impossible de charger les employés.")
    : undefined;

  return (
    <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6">
      <div className="w-full space-y-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Employés</h2>
            <p className="mt-1 text-muted-foreground">
              Créez et gérez les comptes de vos employés.
            </p>
          </div>
          <Button render={<Link href="/admin/dashboard/employees/new" />}>
            <UserPlus aria-hidden="true" />
            Ajouter un employé
          </Button>
        </header>

        <Card>
          <CardHeader className="gap-4 border-b sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <CardTitle>Liste des employés</CardTitle>
              <CardDescription>
                {employeePage?.meta.total ?? 0} employé
                {(employeePage?.meta.total ?? 0) === 1 ? "" : "s"} enregistré
                {(employeePage?.meta.total ?? 0) === 1 ? "" : "s"}.
              </CardDescription>
            </div>
            <div className="grid w-full gap-3 sm:max-w-3xl sm:grid-cols-[minmax(220px,1fr)_minmax(140px,0.6fr)_minmax(170px,0.7fr)]">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                aria-label="Rechercher un employé"
                placeholder="Rechercher..."
                value={query}
                  onChange={(event) => { setQuery(event.target.value); setPage(1); }}
                className="h-10 pl-9"
              />
            </div>
            <select aria-label="Filtrer par statut" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm">
              <option value="">Tous les statuts</option>
              <option value="active">Actifs</option>
              <option value="inactive">Désactivés</option>
            </select>
            <select aria-label="Filtrer par département" value={departmentFilter} onChange={(event) => { setDepartmentFilter(event.target.value); setPage(1); }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm">
              <option value="">Tous les départements</option>
              {departments?.data.map((department) => <option key={department.uuid} value={department.uuid}>{department.name}</option>)}
            </select>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table className="min-w-225">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Employé</TableHead>
                  <TableHead>Adresse e-mail</TableHead>
                  <TableHead>Département</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Dernière connexion</TableHead>
                  <TableHead className="pr-5 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {errorMessage ? (
                  <AdminTableStateRow colSpan={6} error={errorMessage} />
                ) : isLoading ? (
                  <AdminTableStateRow colSpan={6} loading />
                ) : filteredEmployees.length > 0 ? (
                  filteredEmployees.map((employee) => {
                    const initials =
                      `${employee.name[0]}${employee.last_name[0]}`.toUpperCase();

                    return (
                      <TableRow key={employee.uuid}>
                        <TableCell className="pl-5">
                          <div className="flex items-center gap-3">
                            <Avatar className="size-9 rounded-lg">
                              <AvatarImage src={employee.photo_url ?? undefined} alt={`Photo de ${employee.name} ${employee.last_name}`} />
                              <AvatarFallback className="rounded-lg bg-primary/10 text-xs font-semibold text-primary">
                                {initials}
                              </AvatarFallback>
                            </Avatar>
                            <span><span className="block font-medium">{employee.name} {employee.last_name}</span><span className="block text-xs text-muted-foreground">{employee.job_title || "Poste non renseigné"}{employee.hired_at ? ` · Embauché(e) le ${new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${employee.hired_at.slice(0, 10)}T00:00:00Z`))}` : ""}</span></span>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {employee.email}
                        </TableCell>
                        <TableCell>{employee.department?.name ?? "—"}</TableCell>
                        <TableCell>
                          <Badge
                            variant={employee.is_active ? "success" : "secondary"}
                            className="gap-1.5 px-2.5 py-1"
                          >
                            <span
                              className="size-1.5 rounded-full bg-current"
                              aria-hidden="true"
                            />
                            {employee.is_active ? "Actif" : "Inactif"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {formatLastLogin(employee.last_login_at)}
                        </TableCell>
                        <TableCell className="pr-5 text-right">
                          <div className="flex flex-wrap justify-end gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              render={
                                <Link
                                  href={`/admin/dashboard/employees/${encodeURIComponent(employee.uuid)}/edit`}
                                />
                              }
                              disabled={mutationPending}
                            >
                              Modifier
                            </Button>
                            {currentUser?.role === "admin" && employee.is_active && employee.department_id && ["rh", "ressources humaines", "ressources humaines et paie", "human resources", "hr"].includes((employee.department?.name ?? "").trim().toLocaleLowerCase("fr-FR")) && (
                              <Button type="button" size="sm" variant="outline" disabled={mutationPending} onClick={() => void grantHrAccess(employee)}>
                                <KeyRound aria-hidden="true" /> Accès RH
                              </Button>
                            )}
                            {currentUser?.role === "admin" && employee.is_active && (
                              <AlertDialog>
                                <AlertDialogTrigger
                                  render={
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      disabled={mutationPending}
                                    />
                                  }
                                >
                                  <QrCode aria-hidden="true" />
                                  Renouveler QR
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      Renouveler le badge QR ?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Le nouveau badge invalidera immédiatement
                                      le QR actuellement détenu par le salarié.
                                      Imprimez la nouvelle carte après émission.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Annuler</AlertDialogCancel>
                                    <AlertDialogAction
                                      disabled={isIssuingBadge}
                                      onClick={() =>
                                        void regenerateEmployeeBadge(employee)
                                      }
                                    >
                                      Émettre un nouveau QR
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                            {employee.is_active ? (
                              <AlertDialog>
                                <AlertDialogTrigger
                                  render={
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="destructive"
                                      disabled={mutationPending}
                                    />
                                  }
                                >
                                  Supprimer
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      Supprimer cet employé ?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Le compte sera désactivé et son badge
                                      révoqué. Son historique et ses pointages
                                      seront conservés.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Annuler</AlertDialogCancel>
                                    <AlertDialogAction
                                      variant="destructive"
                                      onClick={() =>
                                        void changeEmployeeStatus(employee)
                                      }
                                    >
                                      Désactiver le compte
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={mutationPending}
                                onClick={() =>
                                  void changeEmployeeStatus(employee)
                                }
                              >
                                Réactiver
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={6} className="p-3 whitespace-normal">
                      <Empty className="min-h-64 border-0">
                        <EmptyHeader>
                          <EmptyMedia variant="icon">
                            <UsersRound aria-hidden="true" />
                          </EmptyMedia>
                          <EmptyTitle>
                            {employees.length === 0
                              ? "Aucun employé pour le moment"
                              : "Aucun résultat"}
                          </EmptyTitle>
                          <EmptyDescription>
                            {employees.length === 0
                              ? "Utilisez « Ajouter un employé » pour créer un compte dans l’API."
                              : "Aucun employé ne correspond à votre recherche."}
                          </EmptyDescription>
                        </EmptyHeader>
                      </Empty>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            {employeePage && (
              <AdminPagination
                meta={employeePage.meta}
                onPageChange={setPage}
              />
            )}
          </CardContent>
        </Card>
        {currentUser?.role === "admin" && <Card><CardHeader><CardTitle>Comptes responsables RH</CardTitle><CardDescription>Pour donner cet accès, affectez d’abord un employé au département Ressources humaines, puis utilisez le bouton « Accès RH » dans sa ligne.</CardDescription></CardHeader><CardContent className="space-y-3">{hrUsers?.data.length ? hrUsers.data.map((hrUser) => <div key={hrUser.uuid} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div><p className="font-medium">{hrUser.name} {hrUser.last_name}</p><p className="text-sm text-muted-foreground">{hrUser.email} · {hrUser.department?.name ?? "Sans département"}</p></div><Button type="button" size="sm" variant="outline" disabled={mutationPending || !hrUser.department_id} onClick={() => void revokeHrAccess(hrUser)}>Retirer l’accès RH</Button></div>) : <p className="text-sm text-muted-foreground">Aucun compte RH configuré.</p>}</CardContent></Card>}
      </div>
      <Drawer
        open={badgeCard !== null}
        onOpenChange={(open) => {
          if (!open) {
            setBadgeCard(null);
          }
        }}
        swipeDirection="right"
      >
        <DrawerContent className="max-h-dvh max-w-[min(100vw,32rem)] rounded-l-2xl rounded-r-none border-l border-t-0">
          <DrawerHeader className="border-b p-6 text-left">
            <DrawerTitle className="text-xl">Nouveau badge QR</DrawerTitle>
            <DrawerDescription>
              L’ancien code est révoqué et cette nouvelle carte a été envoyée
              par e-mail. Vous pouvez aussi l’imprimer ici.
            </DrawerDescription>
          </DrawerHeader>
          {badgeCard && (
            <div className="flex-1 overflow-y-auto p-6">
              <EmployeeBadgeCard
                employee={badgeCard.employee}
                badgeQrPayload={badgeCard.badgeQrPayload}
              />
            </div>
          )}
          <DrawerFooter className="border-t bg-background p-5">
            <DrawerClose
              render={
                <Button type="button" variant="outline">
                  Terminer
                </Button>
              }
            />
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </main>
  );
}
