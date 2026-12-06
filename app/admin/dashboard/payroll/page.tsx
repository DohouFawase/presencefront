"use client";

import { useState, type FormEvent } from "react";
import { CalendarClock, FileSpreadsheet, Save } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
  useApprovePayrollPaymentMutation,
  useDelayPayrollPaymentMutation,
  useGeneratePayrollPaymentsMutation,
  useGetDepartmentsQuery,
  useGetEmployeesQuery,
  useGetPayrollEstimateQuery,
  useGetPayrollPaymentsQuery,
  useMarkPayrollPaymentPaidMutation,
  useSetEmployeeCompensationMutation,
} from "@/services/admin-api";
import type { PayrollPayment } from "@/types/admin";

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function downloadFile(path: string) {
  const anchor = document.createElement("a");
  anchor.href = path;
  anchor.download = "estimation-paie.xlsx";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

function defaultScheduledDate() {
  const today = new Date();
  if (today.getDate() > 25) today.setMonth(today.getMonth() + 1, 1);
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-28`;
}

function addDays(dateString: string, days: number) {
  const date = new Date(`${dateString}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function formatDate(dateString: string) {
  const date = new Date(`${dateString}T12:00:00Z`);
  return Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(date)
    : "Date indisponible";
}

function localToday() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

function laterDate(first: string, second: string) {
  return first > second ? first : second;
}

const paymentStatusLabels: Record<PayrollPayment["status"], string> = {
  scheduled: "Prévu",
  delayed: "Reporté",
  paid: "Payé confirmé",
};

export default function PayrollPage() {
  const currentUser = useAppSelector((state) => state.auth.user);
  const [month, setMonth] = useState(currentMonth);
  const [departmentId, setDepartmentId] = useState("");
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("");
  const [effectiveFrom, setEffectiveFrom] = useState(`${currentMonth()}-01`);
  const [scheduledOn, setScheduledOn] = useState(defaultScheduledDate);
  const [today] = useState(localToday);
  const [delayPayment, setDelayPayment] = useState<PayrollPayment | null>(null);
  const [delayDate, setDelayDate] = useState("");
  const [employeeMessage, setEmployeeMessage] = useState("");
  const [internalReason, setInternalReason] = useState("");
  const departments = useGetDepartmentsQuery({ page: 1, status: "active" });
  const employees = useGetEmployeesQuery({
    page: 1,
    status: "active",
    ...(employeeSearch.trim() ? { search: employeeSearch.trim() } : {}),
  });
  const estimate = useGetPayrollEstimateQuery({
    month,
    ...(departmentId ? { department_id: departmentId } : {}),
  });
  const [setCompensation, { isLoading: saving }] =
    useSetEmployeeCompensationMutation();
  const [generatePayments, { isLoading: isGenerating }] =
    useGeneratePayrollPaymentsMutation();
  const [delayPaymentMutation, { isLoading: isDelaying }] =
    useDelayPayrollPaymentMutation();
  const [approvePayment, { isLoading: isApproving }] =
    useApprovePayrollPaymentMutation();
  const [markPaymentPaid, { isLoading: isMarkingPaid }] =
    useMarkPayrollPaymentPaidMutation();
  const payments = useGetPayrollPaymentsQuery({
    month,
    ...(departmentId ? { department_id: departmentId } : {}),
  });
  const report = estimate.data?.data;

  const employeeOptions = employees.data?.data ?? [];

  async function saveCompensation(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!employeeId || !amount || !currency.trim() || !effectiveFrom) {
      toast.error(
        "Sélectionnez un employé et renseignez le montant, la devise et la date d’effet.",
      );
      return;
    }
    if (
      Number(amount) <= 0 ||
      !Number.isFinite(Number(amount)) ||
      !/^[A-Z]{3}$/.test(currency.trim())
    ) {
      toast.error(
        "Vérifiez le montant et saisissez un code devise de trois lettres, par exemple XOF.",
      );
      return;
    }
    try {
      await setCompensation({
        uuid: employeeId,
        monthly_amount: Number(amount),
        currency: currency.trim().toUpperCase(),
        effective_from: effectiveFrom,
      }).unwrap();
      toast.success("Rémunération mensuelle enregistrée dans l’historique.");
      setAmount("");
    } catch (error) {
      toast.error(
        getQueryErrorMessage(
          error,
          "Impossible d’enregistrer la rémunération.",
        ),
      );
    }
  }

  function exportExcel() {
    const query = new URLSearchParams({
      month,
      ...(departmentId ? { department_id: departmentId } : {}),
    });
    const scope = currentUser?.role === "hr" ? "hr" : "admin";
    downloadFile(
      `/api/backend/v1/${scope}/payroll/estimate/export?${query.toString()}`,
    );
  }

  async function generatePaymentRun() {
    try {
      const result = await generatePayments({
        month,
        scheduled_on: scheduledOn,
      }).unwrap();
      toast.success(
        `${result.data.created} paie(s) préparée(s), ${result.data.already_existing} déjà existante(s), ${result.data.missing_salary} sans salaire défini.`,
      );
    } catch (error) {
      toast.error(
        getQueryErrorMessage(error, "Impossible de préparer les paiements."),
      );
    }
  }

  function openDelayForm(payment: PayrollPayment) {
    setDelayPayment(payment);
    setDelayDate(addDays(payment.expected_on, 2));
    setEmployeeMessage("");
    setInternalReason("");
  }

  async function submitDelay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!delayPayment) return;
    try {
      await delayPaymentMutation({
        uuid: delayPayment.uuid,
        expected_on: delayDate,
        employee_message: employeeMessage.trim(),
        internal_reason: internalReason.trim(),
      }).unwrap();
      toast.success(
        "Le report est enregistré et l’employé a été averti en privé.",
      );
      setDelayPayment(null);
    } catch (error) {
      toast.error(
        getQueryErrorMessage(error, "Impossible de reporter le paiement."),
      );
    }
  }

  async function confirmPaid(payment: PayrollPayment) {
    try {
      await markPaymentPaid(payment.uuid).unwrap();
      toast.success("Paiement marqué comme effectué; l’employé a été informé.");
    } catch (error) {
      toast.error(
        getQueryErrorMessage(error, "Impossible de confirmer le paiement."),
      );
    }
  }

  async function approvePayroll(payment: PayrollPayment) {
    try {
      await approvePayment(payment.uuid).unwrap();
      toast.success("Paie approuvée; l’employé a reçu sa date de versement.");
    } catch (error) { toast.error(getQueryErrorMessage(error, "Impossible d’approuver cette paie.")); }
  }

  return (
    <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6">
      <div className="w-full space-y-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight">Paie estimative</h1>
          <p className="mt-1 max-w-3xl text-muted-foreground">
            Estimation du salaire mensuel brut fixe. Les retenues, cotisations
            et règles légales ne sont pas calculées.
          </p>
        </header>
        <Card>
          <CardHeader className="border-b">
            <CardTitle>Enregistrer une rémunération</CardTitle>
            <CardDescription>
              Chaque changement crée une nouvelle période historique; l’accès
              est réservé aux comptes autorisés.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 md:p-6">
            <form
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
              onSubmit={(event) => void saveCompensation(event)}
            >
              <div className="space-y-2">
                <label
                  className="text-sm font-medium"
                  htmlFor="salary-employee-search"
                >
                  Rechercher un employé
                </label>
                <Input
                  id="salary-employee-search"
                  value={employeeSearch}
                  onChange={(event) => {
                    setEmployeeSearch(event.target.value);
                    setEmployeeId("");
                  }}
                  placeholder="Nom ou e-mail"
                />
              </div>
              <div className="space-y-2">
                <label
                  className="text-sm font-medium"
                  htmlFor="salary-employee"
                >
                  Employé
                </label>
                <select
                  id="salary-employee"
                  required
                  value={employeeId}
                  onChange={(event) => setEmployeeId(event.target.value)}
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="">Sélectionner</option>
                  {employeeOptions.map((employee) => (
                    <option key={employee.uuid} value={employee.uuid}>
                      {employee.name} {employee.last_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="salary-amount">
                  Salaire mensuel brut
                </label>
                <Input
                  id="salary-amount"
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label
                  className="text-sm font-medium"
                  htmlFor="salary-currency"
                >
                  Devise (code ISO)
                </label>
                <Input
                  id="salary-currency"
                  required
                  minLength={3}
                  maxLength={3}
                  placeholder="Ex. XOF"
                  value={currency}
                  onChange={(event) =>
                    setCurrency(event.target.value.toUpperCase())
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="salary-start">
                  Date d’effet
                </label>
                <Input
                  id="salary-start"
                  type="date"
                  required
                  value={effectiveFrom}
                  onChange={(event) => setEffectiveFrom(event.target.value)}
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-5">
                <Button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveCompensation()}
                >
                  {saving ? (
                    "Enregistrement…"
                  ) : (
                    <>
                      <Save aria-hidden="true" />
                      Enregistrer le salaire
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-col gap-3 border-b sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle>Estimation mensuelle</CardTitle>
              <CardDescription>
                {report?.summary.with_compensation ?? 0} employé(s) avec
                rémunération définie sur {report?.period.month ?? month}.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={!report || estimate.isFetching}
              onClick={exportExcel}
            >
              <FileSpreadsheet aria-hidden="true" />
              Exporter Excel
            </Button>
          </CardHeader>
          <CardContent className="space-y-4 p-4 md:p-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium">
                Mois
                <Input
                  type="month"
                  value={month}
                  onChange={(event) => setMonth(event.target.value)}
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                Département
                <select
                  value={departmentId}
                  onChange={(event) => setDepartmentId(event.target.value)}
                  className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="">Tous les départements</option>
                  {departments.data?.data.map((item) => (
                    <option key={item.uuid} value={item.uuid}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {estimate.error ? (
              <p
                role="alert"
                className="rounded-md border p-3 text-sm text-destructive"
              >
                {getQueryErrorMessage(
                  estimate.error,
                  "Impossible de calculer l’estimation.",
                )}
              </p>
            ) : estimate.isLoading ? (
              <p className="text-sm text-muted-foreground">
                Calcul de l’estimation…
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employé</TableHead>
                    <TableHead>Département</TableHead>
                    <TableHead>Montant brut</TableHead>
                    <TableHead>Net</TableHead>
                    <TableHead>État</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report?.employees.length ? (
                    report.employees.map((row) => (
                      <TableRow key={row.employee_id}>
                        <TableCell className="font-medium">
                          {row.employee_name}
                        </TableCell>
                        <TableCell>{row.department ?? "—"}</TableCell>
                        <TableCell>
                          {row.monthly_gross
                            ? `${Number(row.monthly_gross).toLocaleString("fr-FR")} ${row.currency}`
                            : "—"}
                        </TableCell>
                        <TableCell>Non calculé</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              row.calculation_status === "gross_only"
                                ? "success"
                                : "warning"
                            }
                          >
                            {row.calculation_status === "gross_only"
                              ? "Brut fixe"
                              : "Salaire manquant"}
                          </Badge>
                          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                            {row.note}
                          </p>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="py-10 text-center text-sm text-muted-foreground"
                      >
                        Aucun employé actif ne correspond à ce filtre.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="border-b">
            <div className="flex items-center gap-2">
              <CalendarClock className="size-5 text-primary" />
              <CardTitle>Suivi des versements</CardTitle>
            </div>
            <CardDescription>
              Préparez les paies fixes à partir des rémunérations enregistrées.
              Une seconde personne admin/RH doit approuver avant la confirmation
              du paiement. Le RH peut reporter un versement et avertir l’employé
              en privé. Cette page ne réalise pas de virement bancaire.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 p-4 md:p-6">
            <div className="grid gap-3 rounded-lg border bg-muted/20 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <label className="grid gap-1.5 text-sm font-medium">
                Mois de paie
                <Input
                  type="month"
                  value={month}
                  onChange={(event) => setMonth(event.target.value)}
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                Date de versement prévue
                <Input
                  type="date"
                  value={scheduledOn}
                  onChange={(event) => setScheduledOn(event.target.value)}
                />
              </label>
              <Button
                type="button"
                disabled={isGenerating || !scheduledOn}
                onClick={() => void generatePaymentRun()}
                className="cursor-pointer"
              >
                {isGenerating ? "Préparation…" : "Préparer les paies du mois"}
              </Button>
            </div>
            {payments.error ? (
              <p role="alert" className="text-sm text-destructive">
                {getQueryErrorMessage(
                  payments.error,
                  "Impossible de charger le suivi de paie.",
                )}
              </p>
            ) : payments.isLoading ? (
              <p className="text-sm text-muted-foreground">
                Chargement des paiements…
              </p>
            ) : payments.data?.data.length ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employé</TableHead>
                      <TableHead>Montant fixe</TableHead>
                      <TableHead>Date prévue</TableHead>
                      <TableHead>État</TableHead>
                      <TableHead>Validation</TableHead>
                      <TableHead>Message employé</TableHead>
                      <TableHead className="text-right">Actions RH</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.data.data.map((payment) => (
                      <TableRow key={payment.uuid}>
                        <TableCell>
                          <p className="font-medium">
                            {payment.employee
                              ? `${payment.employee.name} ${payment.employee.last_name}`
                              : "Employé"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {payment.employee?.department ?? "Sans département"}
                          </p>
                        </TableCell>
                        <TableCell>
                          {Number(payment.amount).toLocaleString("fr-FR")}{" "}
                          {payment.currency}
                        </TableCell>
                        <TableCell>{formatDate(payment.expected_on)}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              payment.status === "paid"
                                ? "success"
                                : payment.status === "delayed"
                                  ? "warning"
                                  : "secondary"
                            }
                          >
                            {paymentStatusLabels[payment.status]}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={payment.approval_status === "approved" ? "success" : "warning"}>
                            {payment.approval_status === "approved" ? "Approuvée" : "En attente"}
                          </Badge>
                          {payment.approval_status === "approved" && payment.approved_by_name && <p className="mt-1 text-xs text-muted-foreground">Par {payment.approved_by_name}</p>}
                          {payment.approval_status === "pending" && payment.created_by_name && <p className="mt-1 text-xs text-muted-foreground">Préparée par {payment.created_by_name}</p>}
                        </TableCell>
                        <TableCell className="max-w-xs whitespace-normal text-sm">
                          {payment.employee_message ?? "—"}
                          {payment.internal_reason && (
                            <details className="mt-1 text-xs">
                              <summary className="cursor-pointer text-muted-foreground">
                                Cause confidentielle (RH/admin)
                              </summary>
                              <p className="mt-1">{payment.internal_reason}</p>
                            </details>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-2">
                            {payment.status !== "paid" && payment.approval_status === "pending" && (
                              <Button
                                type="button"
                                size="sm"
                                disabled={isApproving || payment.created_by === currentUser?.uuid}
                                onClick={() => void approvePayroll(payment)}
                                className="cursor-pointer"
                                title={payment.created_by === currentUser?.uuid ? "Une autre personne doit approuver cette paie." : "Approuver cette paie"}
                              >
                                {isApproving ? "Validation…" : payment.created_by === currentUser?.uuid ? "Autre approbateur requis" : "Approuver"}
                              </Button>
                            )}
                            {payment.status !== "paid" && payment.approval_status === "approved" && (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={isDelaying || isMarkingPaid || isApproving}
                                  onClick={() => openDelayForm(payment)}
                                  className="cursor-pointer"
                                >
                                  Reporter
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={isDelaying || isMarkingPaid || isApproving}
                                  onClick={() => void confirmPaid(payment)}
                                  className="cursor-pointer"
                                >
                                  Confirmer payé
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                Aucune paie préparée pour ce mois. Choisissez une date puis
                préparez le cycle mensuel.
              </p>
            )}
            {payments.data && payments.data.meta.total > 0 && (
              <p className="text-xs text-muted-foreground">
                « Confirmer payé » doit être utilisé après l’exécution réelle du
                virement par l’entreprise.
              </p>
            )}
          </CardContent>
        </Card>
        {delayPayment && (
          <div
            className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4"
            role="presentation"
            onClick={() => setDelayPayment(null)}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="delay-payment-title"
              onClick={(event) => event.stopPropagation()}
              className="w-full max-w-xl rounded-xl border bg-background p-6 shadow-xl"
            >
              <h2 id="delay-payment-title" className="text-lg font-semibold">
                Reporter le versement
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {delayPayment.employee?.name} {delayPayment.employee?.last_name}{" "}
                · {delayPayment.period} · prévue le{" "}
                {formatDate(delayPayment.expected_on)}
              </p>
              <form
                className="mt-5 space-y-4"
                onSubmit={(event) => void submitDelay(event)}
              >
                <label className="grid gap-1.5 text-sm font-medium">
                  Nouvelle date estimée
                  <Input
                    type="date"
                    min={laterDate(addDays(delayPayment.scheduled_on, 1), today)}
                    required
                    value={delayDate}
                    onChange={(event) => setDelayDate(event.target.value)}
                  />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Explication privée à l’employé
                  <textarea
                    required
                    minLength={10}
                    maxLength={1500}
                    rows={3}
                    value={employeeMessage}
                    onChange={(event) => setEmployeeMessage(event.target.value)}
                    placeholder="Expliquez clairement la situation et la date de versement prévue."
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal"
                  />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Cause interne confidentielle
                  <textarea
                    required
                    minLength={3}
                    maxLength={2000}
                    rows={2}
                    value={internalReason}
                    onChange={(event) => setInternalReason(event.target.value)}
                    placeholder="Visible uniquement par l’administration et le RH."
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal"
                  />
                </label>
                <p className="text-xs text-muted-foreground">
                  La cause interne est chiffrée et n’est jamais envoyée à
                  l’employé. Seule l’explication privée ci-dessus lui sera
                  notifiée.
                </p>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDelayPayment(null)}
                    className="cursor-pointer"
                  >
                    Annuler
                  </Button>
                  <Button
                    type="submit"
                    disabled={isDelaying}
                    className="cursor-pointer"
                  >
                    {isDelaying ? "Enregistrement…" : "Reporter et avertir"}
                  </Button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
