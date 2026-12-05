"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CalendarDays, Mail, MapPin, Phone, Save, UserRound } from "lucide-react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getQueryErrorMessage } from "@/lib/query-error";
import { EmployeeLifecycleChecklist } from "@/components/employee-lifecycle-checklist";
import { employeeEditSchema, type EmployeeEditFormValues } from "@/schemas/employee.schema";
import {
  useGetDepartmentsQuery,
  useGetEmployeeQuery,
  useUpdateEmployeeMutation,
} from "@/services/admin-api";
import type { Employee } from "@/types/admin";

function EmployeeEditFields({ employee }: { employee: Employee }) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [updateEmployee, { isLoading }] = useUpdateEmployeeMutation();
  const { data: departmentPage, isLoading: isLoadingDepartments } = useGetDepartmentsQuery({ page: 1 });
  const selectableDepartments = departmentPage?.data.filter((department) => department.is_active || department.uuid === employee.department_id) ?? [];
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<EmployeeEditFormValues>({
    resolver: zodResolver(employeeEditSchema),
    defaultValues: {
      name: employee.name,
      last_name: employee.last_name,
      job_title: employee.job_title ?? "",
      hired_at: employee.hired_at ?? "",
      email: employee.email,
      phone: employee.phone ?? "",
      address: employee.address ?? "",
      birth_date: employee.birth_date ?? "",
      department_id: employee.department_id ?? "",
    },
    mode: "onBlur",
  });

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  async function handleSave(changes: EmployeeEditFormValues) {
    setSubmitError(null);

    try {
      const formData = new FormData();
      Object.entries(changes).forEach(([key, value]) => formData.append(key, value));
      if (photoFile) formData.append("photo", photoFile);

      await updateEmployee({ uuid: employee.uuid, changes: formData }).unwrap();
      toast.success("Les informations de l’employé ont été mises à jour.");
      router.push("/admin/dashboard/employees");
    } catch (error) {
      setSubmitError(
        getQueryErrorMessage(error, "Impossible de modifier l’employé."),
      );
    }
  }

  return (
    <div className="w-full space-y-6">
      <Link
        href="/admin/dashboard/employees"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Retour à la liste des employés
      </Link>

      <header className="space-y-2">
        <p className="text-sm font-medium text-primary">Gestion de l’équipe</p>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Modifier un employé
        </h2>
        <p className="max-w-2xl text-muted-foreground">
          Mettez à jour les informations du compte de{" "}
          <span className="font-medium text-foreground">
            {employee.name} {employee.last_name}
          </span>
          .
        </p>
      </header>

      <form
        className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(260px,0.8fr)]"
        noValidate
        onSubmit={handleSubmit(handleSave)}
      >
        <Card>
          <CardHeader className="border-b">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <UserRound className="size-5" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <CardTitle>Informations du compte</CardTitle>
                <CardDescription>
                  Vérifiez les changements avant de les enregistrer.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 pt-5">
            <div className="flex flex-col gap-4 rounded-xl border bg-muted/20 p-4 sm:flex-row sm:items-center">
              <Avatar className="size-20 shrink-0">
                <AvatarImage src={photoPreview ?? employee.photo_url ?? undefined} alt={`Photo de ${employee.name} ${employee.last_name}`} />
                <AvatarFallback className="bg-primary/10 font-semibold text-primary">{`${employee.name[0] ?? ""}${employee.last_name[0] ?? ""}`.toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1 space-y-2">
                <label htmlFor="employee-photo" className="text-sm font-medium">Photo de profil <span className="font-normal text-muted-foreground">(facultative)</span></label>
                <Input id="employee-photo" type="file" accept="image/jpeg,image/png,image/webp" disabled={isLoading} onChange={(event) => { const file = event.target.files?.[0] ?? null; setPhotoFile(file); setPhotoPreview(file ? URL.createObjectURL(file) : null); }} />
                <p className="text-xs text-muted-foreground">JPG, PNG ou WebP, 5 Mo maximum.</p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="employee-name" className="text-sm font-medium">
                  Prénom <span className="text-destructive">*</span>
                </label>
                <Input
                  id="employee-name"
                  autoComplete="given-name"
                  className="h-11"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={
                    errors.name ? "employee-name-error" : undefined
                  }
                  disabled={isLoading}
                  {...register("name")}
                />
                {errors.name && (
                  <p
                    id="employee-name-error"
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="employee-last-name"
                  className="text-sm font-medium"
                >
                  Nom de famille <span className="text-destructive">*</span>
                </label>
                <Input
                  id="employee-last-name"
                  autoComplete="family-name"
                  className="h-11"
                  aria-invalid={Boolean(errors.last_name)}
                  aria-describedby={
                    errors.last_name ? "employee-last-name-error" : undefined
                  }
                  disabled={isLoading}
                  {...register("last_name")}
                />
                {errors.last_name && (
                  <p
                    id="employee-last-name-error"
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {errors.last_name.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2"><label htmlFor="employee-job-title" className="text-sm font-medium">Poste occupé</label><Input id="employee-job-title" placeholder="Ex. Développeur logiciel" className="h-11" aria-invalid={Boolean(errors.job_title)} disabled={isLoading} {...register("job_title")} />{errors.job_title && <p role="alert" className="text-sm text-destructive">{errors.job_title.message}</p>}</div>
              <div className="space-y-2"><label htmlFor="employee-hired-at" className="text-sm font-medium">Date d’embauche</label><Input id="employee-hired-at" type="date" className="h-11" aria-invalid={Boolean(errors.hired_at)} disabled={isLoading} {...register("hired_at")} />{errors.hired_at && <p role="alert" className="text-sm text-destructive">{errors.hired_at.message}</p>}</div>
            </div>

            <div className="space-y-2">
              <label htmlFor="employee-email" className="text-sm font-medium">
                Adresse e-mail professionnelle{" "}
                <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Mail
                  className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="employee-email"
                  type="email"
                  autoComplete="email"
                  className="h-11 pl-10"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={
                    errors.email ? "employee-email-error" : undefined
                  }
                  disabled={isLoading}
                  {...register("email")}
                />
              </div>
              {errors.email && (
                <p
                  id="employee-email-error"
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {errors.email.message}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                En cas de changement, la nouvelle adresse servira à la connexion
                et l’e-mail du compte devra être vérifié à nouveau.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="employee-phone" className="text-sm font-medium">Numéro de téléphone <span className="text-destructive">*</span></label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input id="employee-phone" type="tel" autoComplete="tel" className="h-11 pl-10" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "employee-phone-error" : undefined} disabled={isLoading} {...register("phone")} />
                </div>
                {errors.phone && <p id="employee-phone-error" role="alert" className="text-sm text-destructive">{errors.phone.message}</p>}
              </div>
              <div className="space-y-2">
                <label htmlFor="employee-birth-date" className="text-sm font-medium">Date de naissance <span className="text-destructive">*</span></label>
                <div className="relative">
                  <CalendarDays className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input id="employee-birth-date" type="date" autoComplete="bday" className="h-11 pl-10" aria-invalid={Boolean(errors.birth_date)} aria-describedby={errors.birth_date ? "employee-birth-date-error" : undefined} disabled={isLoading} {...register("birth_date")} />
                </div>
                {errors.birth_date && <p id="employee-birth-date-error" role="alert" className="text-sm text-destructive">{errors.birth_date.message}</p>}
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="employee-address" className="text-sm font-medium">Adresse de résidence <span className="text-destructive">*</span></label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 size-4 text-muted-foreground" aria-hidden="true" />
                <textarea id="employee-address" autoComplete="street-address" rows={3} maxLength={2000} className="w-full resize-y rounded-lg border border-input bg-background py-2 pl-10 pr-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? "employee-address-error" : undefined} disabled={isLoading} {...register("address")} />
              </div>
              {errors.address && <p id="employee-address-error" role="alert" className="text-sm text-destructive">{errors.address.message}</p>}
            </div>

            <div className="space-y-2">
              <label htmlFor="employee-department" className="text-sm font-medium">Département</label>
              <select id="employee-department" disabled={isLoading || isLoadingDepartments} className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm" {...register("department_id")}>
                <option value="">Aucun département</option>
                {selectableDepartments.map((department) => <option key={department.uuid} value={department.uuid}>{department.name}{department.is_active ? "" : " (inactif)"}</option>)}
              </select>
            </div>

            {submitError && (
              <Alert variant="destructive">
                <AlertTitle>Modifications non enregistrées</AlertTitle>
                <AlertDescription>{submitError}</AlertDescription>
              </Alert>
            )}

            <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                render={<Link href="/admin/dashboard/employees" />}
                disabled={isLoading}
              >
                Annuler
              </Button>
              <Button type="submit" size="lg" disabled={isLoading || !isDirty}>
                <Save aria-hidden="true" />
                {isLoading
                  ? "Enregistrement…"
                  : "Enregistrer les modifications"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-muted/50">
          <CardHeader>
            <CardTitle>Ce qui ne change pas</CardTitle>
            <CardDescription>
              La modification porte uniquement sur le profil du compte.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-status-success text-status-success-foreground">
                <UserRound className="size-4" aria-hidden="true" />
              </span>
              <p className="text-sm text-muted-foreground">
                Le rôle et le statut du compte restent inchangés.
              </p>
            </div>
            <div className="flex gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-status-info text-status-info-foreground">
                <Mail className="size-4" aria-hidden="true" />
              </span>
              <p className="text-sm text-muted-foreground">
                Aucun mot de passe n’est modifié ou envoyé pendant cette
                opération.
              </p>
            </div>
            <div className="rounded-lg border bg-background/70 p-3 text-xs leading-relaxed text-muted-foreground">
              Le badge QR actuel reste valide. Pour le remplacer, utilisez
              séparément l’action « Renouveler QR » dans la liste des employés.
            </div>
          </CardContent>
        </Card>
      </form>
      <EmployeeLifecycleChecklist employeeUuid={employee.uuid} />
    </div>
  );
}

export function EmployeeEditForm({ uuid }: { uuid: string }) {
  const {
    data: employee,
    error,
    isLoading,
  } = useGetEmployeeQuery(uuid, { skip: !uuid });

  if (isLoading) {
    return (
      <div className="w-full space-y-6" role="status">
        <Link
          href="/admin/dashboard/employees"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Retour à la liste des employés
        </Link>
        <Card>
          <CardContent className="space-y-4 py-8">
            <div className="h-6 w-56 animate-pulse rounded bg-muted" />
            <div className="h-11 w-full animate-pulse rounded bg-muted" />
            <div className="h-11 w-full animate-pulse rounded bg-muted" />
          </CardContent>
        </Card>
        <span className="sr-only">Chargement du compte employé…</span>
      </div>
    );
  }

  if (error || !employee) {
    return (
      <div className="w-full space-y-5">
        <Link
          href="/admin/dashboard/employees"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Retour à la liste des employés
        </Link>
        <Alert variant="destructive">
          <AlertTitle>Employé introuvable</AlertTitle>
          <AlertDescription>
            {error
              ? getQueryErrorMessage(
                  error,
                  "Impossible de charger les informations de cet employé.",
                )
              : "Les informations de cet employé ne sont pas disponibles."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return <EmployeeEditFields key={employee.uuid} employee={employee} />;
}
