"use client";

import { useMemo, useState } from "react";
import { Check, ClipboardList, X } from "lucide-react";
import { toast } from "sonner";

import { AdminEmptyTableRow } from "@/components/admin-empty-table-row";
import { AdminPagination } from "@/components/admin-pagination";
import { AdminTableStateRow } from "@/components/admin-table-state-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  useGetAdminLeaveRequestsQuery,
  useReviewLeaveRequestMutation,
} from "@/services/admin-api";
import type { LeaveRequest, LeaveRequestStatus, LeaveRequestType } from "@/types/admin";

const leaveTypeLabels: Record<LeaveRequestType, string> = {
  paid_leave: "Congé payé",
  sick_leave: "Absence maladie",
  unpaid_leave: "Congé sans solde",
  unjustified_absence: "Absence injustifiée",
};

const statusLabels: Record<LeaveRequestStatus, string> = {
  pending: "En attente",
  approved: "Approuvée",
  rejected: "Refusée",
};

const statusVariants = {
  pending: "warning",
  approved: "success",
  rejected: "destructive",
} as const;

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

export default function LeavesPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<LeaveRequestStatus | "all">("pending");
  const [type, setType] = useState<LeaveRequestType | "all">("all");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const filters = useMemo(
    () => ({
      page,
      ...(status === "all" ? {} : { status }),
      ...(type === "all" ? {} : { type }),
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    }),
    [from, page, search, status, to, type],
  );
  const {
    data: leavePage,
    isLoading,
    error,
  } = useGetAdminLeaveRequestsQuery(filters);
  const [reviewLeaveRequest, { isLoading: isReviewing }] =
    useReviewLeaveRequestMutation();
  const errorMessage = error
    ? getQueryErrorMessage(error, "Impossible de charger les demandes.")
    : undefined;

  function changeStatus(value: string) {
    if (
      value === "all" ||
      value === "pending" ||
      value === "approved" ||
      value === "rejected"
    ) {
      setStatus(value);
      setPage(1);
    }
  }

  async function review(request: LeaveRequest, decision: "approved" | "rejected") {
    try {
      await reviewLeaveRequest({
        uuid: request.uuid,
        status: decision,
      }).unwrap();
      toast.success(
        decision === "approved"
          ? "La demande a été approuvée."
          : "La demande a été refusée.",
      );
    } catch (reviewError) {
      toast.error(
        getQueryErrorMessage(
          reviewError,
          "Impossible de traiter cette demande.",
        ),
      );
    }
  }

  return (
    <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6">
      <div className="w-full space-y-6">
        <header>
          <h2 className="text-2xl font-bold tracking-tight">
            Congés et absences
          </h2>
          <p className="mt-1 text-muted-foreground">
            Examinez les demandes des employés et enregistrez votre décision.
          </p>
        </header>

        <Card>
          <CardHeader className="gap-4 border-b">
            <div className="space-y-1">
              <CardTitle>Demandes des employés</CardTitle>
              <CardDescription>
                {leavePage?.meta.total ?? 0} demande
                {(leavePage?.meta.total ?? 0) === 1 ? "" : "s"}.
              </CardDescription>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <label className="grid gap-1.5 text-sm font-medium">
              Statut
              <select
                className="h-10 min-w-48 rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                value={status}
                onChange={(event) => changeStatus(event.target.value)}
              >
                <option value="pending">En attente</option>
                <option value="approved">Approuvées</option>
                <option value="rejected">Refusées</option>
                <option value="all">Toutes</option>
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">Type de demande
              <select className="h-10 rounded-lg border border-input bg-background px-3 text-sm" value={type} onChange={(event) => { setType(event.target.value as LeaveRequestType | "all"); setPage(1); }}>
                <option value="all">Tous les types</option>{Object.entries(leaveTypeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">Employé
              <Input type="search" placeholder="Nom ou e-mail" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">Période à partir du<Input type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1); }} /></label>
            <label className="grid gap-1.5 text-sm font-medium">Période jusqu’au<Input type="date" min={from || undefined} value={to} onChange={(event) => { setTo(event.target.value); setPage(1); }} /></label>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table className="min-w-240">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Employé</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Période</TableHead>
                  <TableHead>Motif</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="pr-5 text-right">Décision</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {errorMessage ? (
                  <AdminTableStateRow colSpan={6} error={errorMessage} />
                ) : isLoading ? (
                  <AdminTableStateRow colSpan={6} loading />
                ) : leavePage?.data.length ? (
                  leavePage.data.map((request) => (
                    <TableRow key={request.uuid}>
                      <TableCell className="pl-5">
                        <p className="font-medium">
                          {request.user
                            ? `${request.user.name} ${request.user.last_name ?? ""}`.trim()
                            : "Employé indisponible"}
                        </p>
                        {request.user?.email && (
                          <p className="text-xs text-muted-foreground">
                            {request.user.email}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>{leaveTypeLabels[request.type]}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatDate(request.start_date)}
                        {" — "}
                        {formatDate(request.end_date)}
                      </TableCell>
                      <TableCell className="max-w-xs whitespace-normal text-muted-foreground">
                        {request.reason || "Aucun motif précisé"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusVariants[request.status]}>
                          {statusLabels[request.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-5">
                        {request.status === "pending" ? (
                          <div className="flex justify-end gap-2">
                            <Button
                              type="button"
                              size="sm"
                              disabled={isReviewing}
                              onClick={() => void review(request, "approved")}
                            >
                              <Check aria-hidden="true" />
                              Approuver
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              disabled={isReviewing}
                              onClick={() => void review(request, "rejected")}
                            >
                              <X aria-hidden="true" />
                              Refuser
                            </Button>
                          </div>
                        ) : (
                          <span className="block text-right text-sm text-muted-foreground">
                            {request.reviewed_at
                              ? formatDate(request.reviewed_at.slice(0, 10))
                              : "—"}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <AdminEmptyTableRow
                    colSpan={6}
                    icon={ClipboardList}
                    title="Aucune demande"
                    description="Les demandes des employés apparaîtront ici."
                  />
                )}
              </TableBody>
            </Table>
            {leavePage && (
              <AdminPagination meta={leavePage.meta} onPageChange={setPage} />
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
