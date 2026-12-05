/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable react-hooks/incompatible-library */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CalendarDays, Check, KeyRound, Mail, MapPin, Phone, QrCode, UserPlus } from "lucide-react";
import { useForm } from "react-hook-form";

import { EmployeeBadgeCard } from "@/components/employee-badge-card";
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
import { employeeSchema, type EmployeeFormValues } from "@/schemas/employee.schema";
import {
  useCreateEmployeeMutation,
  useGetDepartmentsQuery,
  useGetWorkSitesQuery,
} from "@/services/admin-api";
import type { Employee } from "@/types/admin";

export function EmployeeCreateForm() {
  const localToday = new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
  const [createdEmployee, setCreatedEmployee] = useState<Employee | null>(null);
  const [badgeQrPayload, setBadgeQrPayload] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [createEmployee, { isLoading }] = useCreateEmployeeMutation();
  const {
    data: workSitePage,
    isLoading: isLoadingSites,
    error: workSitesError,
  } = useGetWorkSitesQuery(1);
  const activeSites = workSitePage?.data.filter((site) => site.is_active) ?? [];
  const { data: departmentPage, isLoading: isLoadingDepartments } = useGetDepartmentsQuery({ page: 1, status: "active" });
  const {
    register,
    setValue,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      name: "",
      last_name: "",
      job_title: "",
      hired_at: localToday,
      email: "",
      phone: "",
      address: "",
      birth_date: "",
      workdays: [1, 2, 3, 4, 5],
      work_site_id: "",
      department_id: "",
    },
    mode: "onBlur",
  });
  const selectedWorkSiteId = watch("work_site_id");
  const selectedWorkdays = watch("workdays");

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  useEffect(() => {
    if (!selectedWorkSiteId && activeSites.length === 1) {
      setValue("work_site_id", activeSites[0].uuid, { shouldValidate: true });
    }
  }, [activeSites, selectedWorkSiteId, setValue]);

  async function handleCreate(values: EmployeeFormValues) {
    setSubmitError(null);

    try {
      const formData = new FormData();
      Object.entries(values).forEach(([key, value]) => {
        if (Array.isArray(value)) {
          value.forEach((item) => formData.append(`${key}[]`, String(item)));
        } else {
          formData.append(key, String(value));
        }
      });
      if (photoFile) formData.append("photo", photoFile);

      const result = await createEmployee(formData).unwrap();
      setCreatedEmployee(result.employee);
      setBadgeQrPayload(result.badgeQrPayload);
    } catch (error) {
      setSubmitError(
        getQueryErrorMessage(
          error,
          "Impossible de créer le compte et d’envoyer la carte.",
        ),
      );
    }
  }

  if (createdEmployee && badgeQrPayload) {
    return (
      <div className="w-full space-y-6">
        <Link
          href="/admin/dashboard/employees"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Retour aux employés
        </Link>

        <Alert className="border-status-success/70 bg-status-success/40 text-status-success-foreground">
          <Check aria-hidden="true" />
          <AlertTitle>Employé créé avec succès</AlertTitle>
          <AlertDescription className="text-status-success-foreground">
            La carte QR et le mot de passe initial ont été envoyés à{" "}
            <span className="font-semibold">{createdEmployee.email}</span>.
            L’horaire de 8 h 30 à 18 h avec 15 min de marge a aussi été affecté
            aux jours choisis sur le site sélectionné.
          </AlertDescription>
        </Alert>

        <Card>
          <CardHeader>
            <CardTitle>Carte QR de {createdEmployee.name}</CardTitle>
            <CardDescription>
              Une copie est disponible pour impression ou remise en main propre.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EmployeeBadgeCard
              employee={createdEmployee}
              badgeQrPayload={badgeQrPayload}
            />
          </CardContent>
        </Card>
        <div className="flex justify-end">
          <Button render={<Link href="/admin/dashboard/employees" />}>
            Terminer
          </Button>
        </div>
      </div>
    );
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
          Ajouter un employé
        </h2>
        <p className="max-w-2xl text-muted-foreground">
          Créez son compte professionnel. Sa carte QR et son mot de passe initial
          lui seront envoyés par e-mail.
        </p>
      </header>

      <form
        className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(260px,0.8fr)]"
        noValidate
        onSubmit={handleSubmit(handleCreate)}
      >
        <Card>
          <CardHeader className="border-b">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <UserPlus className="size-5" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <CardTitle>Informations du salarié</CardTitle>
                <CardDescription>
                  Les champs marqués d’un astérisque sont obligatoires.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 pt-5">
            <div className="flex flex-col gap-4 rounded-xl border bg-muted/20 p-4 sm:flex-row sm:items-center">
              <Avatar className="size-20 shrink-0">
                <AvatarImage src={photoPreview ?? undefined} alt="Aperçu de la photo employé" />
                <AvatarFallback className="bg-primary/10 text-primary"><UserPlus className="size-7" aria-hidden="true" /></AvatarFallback>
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
                  placeholder="Ex. Amadou"
                  className="h-11"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "employee-name-error" : undefined}
                  disabled={isLoading}
                  {...register("name")}
                />
                {errors.name && (
                  <p id="employee-name-error" role="alert" className="text-sm text-destructive">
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
                  placeholder="Ex. Diallo"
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
              <div className="space-y-2"><label htmlFor="employee-job-title" className="text-sm font-medium">Poste occupé <span className="text-destructive">*</span></label><Input id="employee-job-title" placeholder="Ex. Développeur logiciel" className="h-11" aria-invalid={Boolean(errors.job_title)} disabled={isLoading} {...register("job_title")} />{errors.job_title && <p role="alert" className="text-sm text-destructive">{errors.job_title.message}</p>}</div>
              <div className="space-y-2"><label htmlFor="employee-hired-at" className="text-sm font-medium">Date d’embauche <span className="text-destructive">*</span></label><Input id="employee-hired-at" type="date" className="h-11" aria-invalid={Boolean(errors.hired_at)} disabled={isLoading} {...register("hired_at")} />{errors.hired_at && <p role="alert" className="text-sm text-destructive">{errors.hired_at.message}</p>}</div>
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
                  placeholder="prenom.nom@entreprise.com"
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
                <p id="employee-email-error" role="alert" className="text-sm text-destructive">
                  {errors.email.message}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Vérifiez l’adresse : elle recevra les identifiants de connexion
                et la carte QR.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="employee-phone" className="text-sm font-medium">
                  Numéro de téléphone <span className="text-destructive">*</span>
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input id="employee-phone" type="tel" autoComplete="tel" placeholder="Ex. +229 01 23 45 67" className="h-11 pl-10" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "employee-phone-error" : undefined} disabled={isLoading} {...register("phone")} />
                </div>
                {errors.phone && <p id="employee-phone-error" role="alert" className="text-sm text-destructive">{errors.phone.message}</p>}
              </div>

              <div className="space-y-2">
                <label htmlFor="employee-birth-date" className="text-sm font-medium">
                  Date de naissance <span className="text-destructive">*</span>
                </label>
                <div className="relative">
                  <CalendarDays className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input id="employee-birth-date" type="date" autoComplete="bday" className="h-11 pl-10" aria-invalid={Boolean(errors.birth_date)} aria-describedby={errors.birth_date ? "employee-birth-date-error" : undefined} disabled={isLoading} {...register("birth_date")} />
                </div>
                {errors.birth_date && <p id="employee-birth-date-error" role="alert" className="text-sm text-destructive">{errors.birth_date.message}</p>}
              </div>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">
                Jours de travail <span className="text-destructive">*</span>
              </legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {[
                  { value: 1, label: "Lundi" },
                  { value: 2, label: "Mardi" },
                  { value: 3, label: "Mercredi" },
                  { value: 4, label: "Jeudi" },
                  { value: 5, label: "Vendredi" },
                ].map((day) => {
                  const checked = selectedWorkdays.includes(day.value);
                  return (
                    <label key={day.value} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm ${checked ? "border-primary bg-primary/5 font-medium text-primary" : "text-muted-foreground hover:bg-muted/50"}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={isLoading}
                        onChange={() => setValue(
                          "workdays",
                          checked
                            ? selectedWorkdays.filter((value) => value !== day.value)
                            : [...selectedWorkdays, day.value].sort(),
                          { shouldDirty: true, shouldValidate: true },
                        )}
                        className="size-4 accent-primary"
                      />
                      {day.label}
                    </label>
                  );
                })}
              </div>
              {errors.workdays && <p role="alert" className="text-sm text-destructive">{errors.workdays.message}</p>}
            </fieldset>

            <div className="space-y-2">
              <label htmlFor="employee-address" className="text-sm font-medium">
                Adresse de résidence <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 size-4 text-muted-foreground" aria-hidden="true" />
                <textarea id="employee-address" autoComplete="street-address" rows={3} maxLength={2000} placeholder="Quartier, rue, ville…" className="w-full resize-y rounded-lg border border-input bg-background py-2 pl-10 pr-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? "employee-address-error" : undefined} disabled={isLoading} {...register("address")} />
              </div>
              {errors.address && <p id="employee-address-error" role="alert" className="text-sm text-destructive">{errors.address.message}</p>}
            </div>

            <div className="space-y-2">
              <label htmlFor="employee-work-site" className="text-sm font-medium">
                Site de travail <span className="text-destructive">*</span>
              </label>
              <select
                id="employee-work-site"
                className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                aria-invalid={Boolean(errors.work_site_id)}
                aria-describedby={
                  errors.work_site_id ? "employee-work-site-error" : undefined
                }
                disabled={isLoading || isLoadingSites || activeSites.length === 0}
                {...register("work_site_id")}
              >
                <option value="">
                  {isLoadingSites ? "Chargement des sites…" : "Choisir un site"}
                </option>
                {activeSites.map((site) => (
                  <option key={site.uuid} value={site.uuid}>
                    {site.name}
                  </option>
                ))}
              </select>
              {errors.work_site_id && (
                <p
                  id="employee-work-site-error"
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {errors.work_site_id.message}
                </p>
              )}
              {workSitesError ? (
                <p role="alert" className="text-sm text-destructive">
                  {getQueryErrorMessage(
                    workSitesError,
                    "Impossible de charger les sites actifs.",
                  )}
                </p>
              ) : activeSites.length === 0 && !isLoadingSites ? (
                <p role="alert" className="text-sm text-destructive">
                  Créez un site actif avant d’ajouter un employé.
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  L’horaire de 8 h 30 à 18 h avec 15 minutes de marge sera
                  appliqué aux jours cochés ci-dessus.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="employee-department" className="text-sm font-medium">Département</label>
              <select id="employee-department" disabled={isLoading || isLoadingDepartments} className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm" {...register("department_id")}>
                <option value="">Aucun département</option>
                {departmentPage?.data.map((department) => <option key={department.uuid} value={department.uuid}>{department.name}</option>)}
              </select>
            </div>

            {submitError && (
              <Alert variant="destructive" role="alert">
                <AlertTitle>Création impossible</AlertTitle>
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
              <Button
                type="submit"
                size="lg"
                disabled={isLoading || isLoadingSites || activeSites.length === 0}
              >
                <UserPlus aria-hidden="true" />
                {isLoading ? "Création et envoi…" : "Créer l’employé"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-muted/50">
          <CardHeader>
            <CardTitle>Après la création</CardTitle>
            <CardDescription>
              Tout est préparé pour son premier jour.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-status-info text-status-info-foreground">
                <Mail className="size-4" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <p className="text-sm font-medium">Un e-mail de bienvenue</p>
                <p className="text-sm text-muted-foreground">
                  Envoyé à l’adresse professionnelle indiquée.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-status-warning text-status-warning-foreground">
                <KeyRound className="size-4" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <p className="text-sm font-medium">Un mot de passe initial</p>
                <p className="text-sm text-muted-foreground">
                  Généré automatiquement et modifiable depuis son espace.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-status-success text-status-success-foreground">
                <QrCode className="size-4" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <p className="text-sm font-medium">Sa carte de pointage</p>
                <p className="text-sm text-muted-foreground">
                  QR personnel inclus dans le même e-mail, avec une copie
                  imprimable ici.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
