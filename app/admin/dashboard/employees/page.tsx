"use client";

import { useState } from "react";
import Link from "next/link";
import { QrCode, Search, UserPlus, UsersRound } from "lucide-react";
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
import {
  useActivateEmployeeMutation,
  useDeactivateEmployeeMutation,
  useGetEmployeesQuery,
  useIssueEmployeeBadgeMutation,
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
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const {
    data: employeePage,
    isLoading,
    error,
  } = useGetEmployeesQuery({
    page,
    ...(query.trim() ? { search: query.trim() } : {}),
    ...(statusFilter ? { status: statusFilter as "active" | "inactive" } : {}),
  });
  const [issueEmployeeBadge, { isLoading: isIssuingBadge }] =
    useIssueEmployeeBadgeMutation();
  const [deactivateEmployee, { isLoading: isDeactivating }] =
    useDeactivateEmployeeMutation();
  const [activateEmployee, { isLoading: isActivating }] =
    useActivateEmployeeMutation();
  const [badgeCard, setBadgeCard] = useState<{
    employee: Employee;
    badgeQrPayload: string;
  } | null>(null);
  const employees = employeePage?.data ?? EMPTY_EMPLOYEES;
  const mutationPending = isDeactivating || isActivating || isIssuingBadge;

  const filteredEmployees = employees;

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
            <div className="grid w-full gap-3 sm:max-w-xl sm:grid-cols-[minmax(220px,1fr)_minmax(140px,0.6fr)]">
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
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table className="min-w-225">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Employé</TableHead>
                  <TableHead>Adresse e-mail</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Dernière connexion</TableHead>
                  <TableHead className="pr-5 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {errorMessage ? (
                  <AdminTableStateRow colSpan={5} error={errorMessage} />
                ) : isLoading ? (
                  <AdminTableStateRow colSpan={5} loading />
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
                            <span className="font-medium">
                              {employee.name} {employee.last_name}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {employee.email}
                        </TableCell>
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
                            {employee.is_active && (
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
                    <TableCell colSpan={5} className="p-3 whitespace-normal">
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
