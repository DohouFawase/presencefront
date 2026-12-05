"use client";

import { useState, type FormEvent } from "react";
import { FileSpreadsheet, Save } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getQueryErrorMessage } from "@/lib/query-error";
import { useAppSelector } from "@/hooks/redux";
import { useGetDepartmentsQuery, useGetEmployeesQuery, useGetPayrollEstimateQuery, useSetEmployeeCompensationMutation } from "@/services/admin-api";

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

export default function PayrollPage() {
  const currentUser = useAppSelector((state) => state.auth.user);
  const [month, setMonth] = useState(currentMonth);
  const [departmentId, setDepartmentId] = useState("");
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("");
  const [effectiveFrom, setEffectiveFrom] = useState(`${currentMonth()}-01`);
  const departments = useGetDepartmentsQuery({ page: 1, status: "active" });
  const employees = useGetEmployeesQuery({ page: 1, status: "active", ...(employeeSearch.trim() ? { search: employeeSearch.trim() } : {}) });
  const estimate = useGetPayrollEstimateQuery({ month, ...(departmentId ? { department_id: departmentId } : {}) });
  const [setCompensation, { isLoading: saving }] = useSetEmployeeCompensationMutation();
  const report = estimate.data?.data;

  const employeeOptions = employees.data?.data ?? [];

  async function saveCompensation(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!employeeId || !amount || !currency.trim() || !effectiveFrom) {
      toast.error("Sélectionnez un employé et renseignez le montant, la devise et la date d’effet.");
      return;
    }
    if (Number(amount) <= 0 || !Number.isFinite(Number(amount)) || !/^[A-Z]{3}$/.test(currency.trim())) {
      toast.error("Vérifiez le montant et saisissez un code devise de trois lettres, par exemple XOF.");
      return;
    }
    try {
      await setCompensation({ uuid: employeeId, monthly_amount: Number(amount), currency: currency.trim().toUpperCase(), effective_from: effectiveFrom }).unwrap();
      toast.success("Rémunération mensuelle enregistrée dans l’historique.");
      setAmount("");
    } catch (error) { toast.error(getQueryErrorMessage(error, "Impossible d’enregistrer la rémunération.")); }
  }

  function exportExcel() {
    const query = new URLSearchParams({ month, ...(departmentId ? { department_id: departmentId } : {}) });
    const scope = currentUser?.role === "hr" ? "hr" : "admin";
    downloadFile(`/api/backend/v1/${scope}/payroll/estimate/export?${query.toString()}`);
  }

  return <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6"><div className="w-full space-y-6">
    <header><h1 className="text-2xl font-bold tracking-tight">Paie estimative</h1><p className="mt-1 max-w-3xl text-muted-foreground">Estimation du salaire mensuel brut fixe. Les retenues, cotisations et règles légales ne sont pas calculées.</p></header>
    <Card><CardHeader className="border-b"><CardTitle>Enregistrer une rémunération</CardTitle><CardDescription>Chaque changement crée une nouvelle période historique; l’accès est réservé aux comptes autorisés.</CardDescription></CardHeader><CardContent className="p-4 md:p-6"><form className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5" onSubmit={(event) => void saveCompensation(event)}>
      <div className="space-y-2"><label className="text-sm font-medium" htmlFor="salary-employee-search">Rechercher un employé</label><Input id="salary-employee-search" value={employeeSearch} onChange={(event) => { setEmployeeSearch(event.target.value); setEmployeeId(""); }} placeholder="Nom ou e-mail" /></div>
      <div className="space-y-2"><label className="text-sm font-medium" htmlFor="salary-employee">Employé</label><select id="salary-employee" required value={employeeId} onChange={(event) => setEmployeeId(event.target.value)} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"><option value="">Sélectionner</option>{employeeOptions.map((employee) => <option key={employee.uuid} value={employee.uuid}>{employee.name} {employee.last_name}</option>)}</select></div>
      <div className="space-y-2"><label className="text-sm font-medium" htmlFor="salary-amount">Salaire mensuel brut</label><Input id="salary-amount" type="number" required min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} /></div>
      <div className="space-y-2"><label className="text-sm font-medium" htmlFor="salary-currency">Devise (code ISO)</label><Input id="salary-currency" required minLength={3} maxLength={3} placeholder="Ex. XOF" value={currency} onChange={(event) => setCurrency(event.target.value.toUpperCase())} /></div>
      <div className="space-y-2"><label className="text-sm font-medium" htmlFor="salary-start">Date d’effet</label><Input id="salary-start" type="date" required value={effectiveFrom} onChange={(event) => setEffectiveFrom(event.target.value)} /></div>
      <div className="sm:col-span-2 lg:col-span-5"><Button type="button" disabled={saving} onClick={() => void saveCompensation()}>{saving ? "Enregistrement…" : <><Save aria-hidden="true" />Enregistrer le salaire</>}</Button></div>
    </form></CardContent></Card>
    <Card><CardHeader className="flex flex-col gap-3 border-b sm:flex-row sm:items-end sm:justify-between"><div><CardTitle>Estimation mensuelle</CardTitle><CardDescription>{report?.summary.with_compensation ?? 0} employé(s) avec rémunération définie sur {report?.period.month ?? month}.</CardDescription></div><Button type="button" variant="outline" disabled={!report || estimate.isFetching} onClick={exportExcel}><FileSpreadsheet aria-hidden="true" />Exporter Excel</Button></CardHeader><CardContent className="space-y-4 p-4 md:p-6"><div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1.5 text-sm font-medium">Mois<Input type="month" value={month} onChange={(event) => setMonth(event.target.value)} /></label><label className="grid gap-1.5 text-sm font-medium">Département<select value={departmentId} onChange={(event) => setDepartmentId(event.target.value)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="">Tous les départements</option>{departments.data?.data.map((item) => <option key={item.uuid} value={item.uuid}>{item.name}</option>)}</select></label></div>
      {estimate.error ? <p role="alert" className="rounded-md border p-3 text-sm text-destructive">{getQueryErrorMessage(estimate.error, "Impossible de calculer l’estimation.")}</p> : estimate.isLoading ? <p className="text-sm text-muted-foreground">Calcul de l’estimation…</p> : <Table><TableHeader><TableRow><TableHead>Employé</TableHead><TableHead>Département</TableHead><TableHead>Montant brut</TableHead><TableHead>Net</TableHead><TableHead>État</TableHead></TableRow></TableHeader><TableBody>{report?.employees.length ? report.employees.map((row) => <TableRow key={row.employee_id}><TableCell className="font-medium">{row.employee_name}</TableCell><TableCell>{row.department ?? "—"}</TableCell><TableCell>{row.monthly_gross ? `${Number(row.monthly_gross).toLocaleString("fr-FR")} ${row.currency}` : "—"}</TableCell><TableCell>Non calculé</TableCell><TableCell><Badge variant={row.calculation_status === "gross_only" ? "success" : "warning"}>{row.calculation_status === "gross_only" ? "Brut fixe" : "Salaire manquant"}</Badge><p className="mt-1 max-w-sm text-xs text-muted-foreground">{row.note}</p></TableCell></TableRow>) : <TableRow><TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">Aucun employé actif ne correspond à ce filtre.</TableCell></TableRow>}</TableBody></Table>}
    </CardContent></Card>
  </div></main>;
}
