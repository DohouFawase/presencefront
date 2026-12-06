"use client";

import { useState } from "react";
import { Bell, Eye } from "lucide-react";
import { toast } from "sonner";

import { AdminEmptyTableRow } from "@/components/admin-empty-table-row";
import { AdminPagination } from "@/components/admin-pagination";
import { AdminTableStateRow } from "@/components/admin-table-state-row";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
} from "@/services/admin-api";

function notificationMessage(data: Record<string, unknown>, fallback: string) {
  if (typeof data.message === "string" && data.message.length > 0) {
    return data.message;
  }

  if (typeof data.employee_name === "string") {
    const site =
      typeof data.work_site === "string" ? ` (${data.work_site})` : "";
    const date =
      typeof data.attendance_date === "string"
        ? ` — ${data.attendance_date}`
        : "";
    return `${data.employee_name} n’a pas pointé${site}${date}.`;
  }

  return fallback;
}

function notificationTypeLabel(notification: {
  type: string;
  data: Record<string, unknown>;
}) {
  const type =
    typeof notification.data.type === "string"
      ? notification.data.type
      : notification.type;

  switch (type) {
    case "employee_absence":
      return "Absence confirmée";
    case "late_arrival":
      return "Retard de pointage";
    case "leave_request_submitted":
      return "Demande de congé reçue";
    case "leave_request_reviewed":
      return notification.data.status === "approved"
        ? "Demande de congé approuvée"
        : notification.data.status === "rejected"
          ? "Demande de congé refusée"
          : "Demande de congé mise à jour";
    case "hr_request_submitted":
      return "Nouvelle demande RH";
    case "hr_request_reviewed":
      return "Demande RH examinée";
    case "birthday_greeting":
      return "Anniversaire";
    case "payroll_payment_delayed":
      return "Salaire reporté";
    case "payroll_payment_scheduled":
      return "Date de paie confirmée";
    case "payroll_payment_paid":
      return "Salaire marqué comme payé";
    default:
      return "Autre notification";
  }
}

export default function NotificationsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const {
    data: notificationPage,
    isLoading,
    error,
  } = useGetNotificationsQuery({
    page,
    ...(status ? { status: status as "read" | "unread" } : {}),
    ...(type ? { type } : {}),
  }, { pollingInterval: 30_000 });
  const [markNotificationRead, { isLoading: isMarkingRead }] =
    useMarkNotificationReadMutation();
  const errorMessage = error
    ? getQueryErrorMessage(error, "Impossible de charger les notifications.")
    : undefined;

  async function markAsRead(id: string) {
    try {
      await markNotificationRead(id).unwrap();
      toast.success("La notification a été marquée comme lue.");
    } catch (mutationError) {
      toast.error(
        getQueryErrorMessage(
          mutationError,
          "Impossible de mettre à jour la notification.",
        ),
      );
    }
  }

  return (
    <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6">
      <div className="w-full space-y-6">
        <header>
          <h2 className="text-2xl font-bold tracking-tight">Notifications</h2>
          <p className="mt-1 text-muted-foreground">
            Consultez les alertes et les événements de votre espace.
          </p>
        </header>

        <Card>
          <CardHeader className="border-b">
            <CardTitle>Centre de notifications</CardTitle>
            <CardDescription>
              {notificationPage?.meta.total ?? 0} notification
              {(notificationPage?.meta.total ?? 0) === 1 ? "" : "s"}.
              {" "}Mises à jour en temps réel, avec actualisation de secours
              toutes les 30 secondes.
            </CardDescription>
            <div className="grid gap-3 pt-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium">Statut
                <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm">
                  <option value="">Toutes les notifications</option><option value="unread">Non lues</option><option value="read">Lues</option>
                </select>
              </label>
              <label className="grid gap-1.5 text-sm font-medium">Catégorie
                <select value={type} onChange={(event) => { setType(event.target.value); setPage(1); }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm">
                  <option value="">Toutes les catégories</option><option value="employee_absence">Absence confirmée</option><option value="late_arrival">Retard de pointage</option><option value="leave_request_submitted">Demande de congé reçue</option><option value="leave_request_reviewed">Demande de congé mise à jour</option><option value="hr_request_submitted">Demande RH reçue</option><option value="hr_request_reviewed">Demande RH examinée</option><option value="birthday_greeting">Anniversaire</option><option value="payroll_payment_scheduled">Date de paie confirmée</option><option value="payroll_payment_delayed">Salaire reporté</option><option value="payroll_payment_paid">Salaire payé</option>
                </select>
              </label>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table className="min-w-180">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Notification</TableHead>
                  <TableHead>Catégorie</TableHead>
                  <TableHead>Reçue le</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="pr-5 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {errorMessage ? (
                  <AdminTableStateRow colSpan={5} error={errorMessage} />
                ) : isLoading ? (
                  <AdminTableStateRow colSpan={5} loading />
                ) : notificationPage?.data.length ? (
                  notificationPage.data.map((notification) => (
                    <TableRow key={notification.id}>
                      <TableCell className="max-w-lg pl-5 whitespace-normal">
                        {notificationMessage(
                          notification.data,
                          "Nouvelle notification reçue.",
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="info">
                          {notificationTypeLabel(notification)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Intl.DateTimeFormat("fr-FR", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(new Date(notification.created_at))}
                      </TableCell>
                      <TableCell>
                        {notification.read_at ? (
                          <Badge variant="secondary">Lue</Badge>
                        ) : (
                          <Badge variant="warning">Non lue</Badge>
                        )}
                      </TableCell>
                      <TableCell className="pr-5 text-right">
                        {!notification.read_at && (
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="outline"
                            aria-label="Marquer comme lue"
                            title="Marquer comme lue"
                            disabled={isMarkingRead}
                            onClick={() => void markAsRead(notification.id)}
                          >
                            <Eye aria-hidden="true" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <AdminEmptyTableRow
                    colSpan={5}
                    icon={Bell}
                    title="Aucune notification"
                    description="Les alertes de votre compte apparaîtront ici lorsqu’elles seront chargées."
                  />
                )}
              </TableBody>
            </Table>
            {notificationPage && (
              <AdminPagination
                meta={notificationPage.meta}
                onPageChange={setPage}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
