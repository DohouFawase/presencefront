"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { LockKeyhole, Save, UserRound } from "lucide-react";
import { useForm } from "react-hook-form";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NotificationPreferencesCard } from "@/components/notification-preferences-card";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { getQueryErrorMessage } from "@/lib/query-error";
import { adminPasswordSchema, adminProfileSchema, type AdminPasswordFormValues, type AdminProfileFormValues } from "@/schemas/admin-settings.schema";
import { useChangePasswordMutation, useResendEmailVerificationMutation, useUpdateMyProfileMutation } from "@/services/admin-api";
import { updateAuthUser } from "@/slice/auth.slice";

export function AdminAccountSettings() {
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();
  const [profileMessage, setProfileMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [profileError, setProfileError] = useState(false);
  const [passwordError, setPasswordError] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [updateProfile, { isLoading: isSavingProfile }] = useUpdateMyProfileMutation();
  const [changePassword, { isLoading: isChangingPassword }] = useChangePasswordMutation();
  const [resendVerification, { isLoading: isSendingVerification }] = useResendEmailVerificationMutation();
  const displayName = [user?.name, user?.last_name].filter(Boolean).join(" ") || "Compte connecté";
  const initials = `${user?.name?.trim().charAt(0) ?? ""}${user?.last_name?.trim().charAt(0) ?? ""}`.toUpperCase() || "U";

  const profileForm = useForm<AdminProfileFormValues>({
    resolver: zodResolver(adminProfileSchema),
    defaultValues: { fullName: displayName, email: user?.email ?? "", phone: user?.phone ?? "", address: user?.address ?? "", birthDate: user?.birth_date ?? "" },
    mode: "onBlur",
  });
  const resetProfileForm = profileForm.reset;
  const passwordForm = useForm<AdminPasswordFormValues>({
    resolver: zodResolver(adminPasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
    mode: "onBlur",
  });

  useEffect(() => {
    resetProfileForm({ fullName: displayName, email: user?.email ?? "", phone: user?.phone ?? "", address: user?.address ?? "", birthDate: user?.birth_date ?? "" });
  }, [displayName, resetProfileForm, user?.address, user?.birth_date, user?.email, user?.phone]);

  async function handleProfileSave(values: AdminProfileFormValues) {
    setProfileMessage("");
    setProfileError(false);
    const body = new FormData();
    body.set("full_name", values.fullName.trim());
    body.set("email", values.email.trim());
    body.set("phone", values.phone ?? "");
    body.set("address", values.address ?? "");
    body.set("birth_date", values.birthDate ?? "");
    if (photo) body.set("photo", photo);
    try {
      const result = await updateProfile(body).unwrap();
      dispatch(updateAuthUser(result.data));
      setPhoto(null);
      setProfileMessage(result.data.email_verified_at ? "Profil enregistré." : "Profil enregistré. Une nouvelle adresse e-mail devra être vérifiée.");
    } catch (error) {
      setProfileError(true);
      setProfileMessage(getQueryErrorMessage(error, "Impossible d’enregistrer le profil."));
    }
  }

  async function handlePasswordSave(values: AdminPasswordFormValues) {
    setPasswordMessage("");
    setPasswordError(false);
    try {
      const result = await changePassword({ current_password: values.currentPassword, password: values.newPassword, password_confirmation: values.confirmPassword }).unwrap();
      setPasswordMessage(result.message);
      passwordForm.reset();
    } catch (error) {
      setPasswordError(true);
      setPasswordMessage(getQueryErrorMessage(error, "Impossible de modifier le mot de passe."));
    }
  }

  return (
    <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-10 md:px-6">
      <div className="w-full space-y-6">
        <header className="space-y-2">
          <p className="text-sm font-medium text-primary">{user?.role === "hr" ? "Espace RH" : "Espace administrateur"}</p>
          <h1 className="text-2xl font-bold tracking-tight">Profil et paramètres</h1>
          <p className="text-muted-foreground">Modifiez votre profil, sécurisez votre compte et réglez vos notifications.</p>
        </header>

        <Card>
          <CardHeader className="flex flex-row items-center gap-4 space-y-0">
            <Avatar size="lg" className="bg-primary text-primary-foreground">
              <AvatarImage src={user?.photo_url ?? undefined} alt={displayName} />
              <AvatarFallback className="bg-primary font-semibold text-primary-foreground">{initials}</AvatarFallback>
            </Avatar>
            <div className="min-w-0"><CardTitle>{displayName}</CardTitle><CardDescription>{user?.email}</CardDescription><p className="mt-1 text-sm text-muted-foreground">{user?.job_title ?? (user?.role === "hr" ? "Ressources humaines" : "Administration")}</p></div>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader><div className="flex items-center gap-2"><UserRound className="size-5 text-primary" aria-hidden="true" /><CardTitle>Informations du profil</CardTitle></div><CardDescription>Votre nouveau nom et votre adresse e-mail sont enregistrés sur votre compte.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <form className="space-y-5" noValidate onSubmit={profileForm.handleSubmit(handleProfileSave)}>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2"><label htmlFor="fullName" className="text-sm font-medium">Nom complet</label><Input id="fullName" autoComplete="name" placeholder="Votre nom complet" className="h-11" aria-invalid={Boolean(profileForm.formState.errors.fullName)} {...profileForm.register("fullName")} />{profileForm.formState.errors.fullName && <p role="alert" className="text-sm text-destructive">{profileForm.formState.errors.fullName.message}</p>}</div>
                <div className="space-y-2"><label htmlFor="profileEmail" className="text-sm font-medium">Adresse e-mail</label><Input id="profileEmail" type="email" autoComplete="email" placeholder="nom@entreprise.com" className="h-11" aria-invalid={Boolean(profileForm.formState.errors.email)} {...profileForm.register("email")} />{profileForm.formState.errors.email && <p role="alert" className="text-sm text-destructive">{profileForm.formState.errors.email.message}</p>}</div>
                <div className="space-y-2"><label htmlFor="profilePhone" className="text-sm font-medium">Téléphone</label><Input id="profilePhone" type="tel" autoComplete="tel" className="h-11" {...profileForm.register("phone")} /></div>
                <div className="space-y-2"><label htmlFor="profileBirthDate" className="text-sm font-medium">Date de naissance</label><Input id="profileBirthDate" type="date" {...profileForm.register("birthDate")} /></div>
                <div className="space-y-2 sm:col-span-2"><label htmlFor="profileAddress" className="text-sm font-medium">Adresse</label><textarea id="profileAddress" rows={2} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" {...profileForm.register("address")} /></div>
                <div className="space-y-2 sm:col-span-2"><label htmlFor="profilePhoto" className="text-sm font-medium">Photo de profil <span className="font-normal text-muted-foreground">(JPG, PNG ou WebP, 5 Mo maximum)</span></label><Input id="profilePhoto" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setPhoto(event.target.files?.[0] ?? null)} className="cursor-pointer" /></div>
              </div>
              <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between"><p role={profileError ? "alert" : "status"} className={profileError ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>{profileMessage}</p><Button type="submit" size="lg" disabled={isSavingProfile} className="shrink-0 cursor-pointer"><Save />{isSavingProfile ? "Enregistrement…" : "Enregistrer le profil"}</Button></div>
            </form>
            {user?.email_verified_at === null && <div className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3"><p className="flex-1 text-sm text-muted-foreground">L’adresse e-mail du compte n’est pas vérifiée.</p><Button type="button" variant="outline" disabled={isSendingVerification} onClick={() => void resendVerification().unwrap().then((result) => setProfileMessage(result.message)).catch((error) => setProfileMessage(getQueryErrorMessage(error, "Impossible d’envoyer le lien.")))} className="cursor-pointer">{isSendingVerification ? "Envoi…" : "Renvoyer le lien de vérification"}</Button></div>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><div className="flex items-center gap-2"><LockKeyhole className="size-5 text-primary" aria-hidden="true" /><CardTitle>Sécurité</CardTitle></div><CardDescription>Changez le mot de passe utilisé pour vous connecter.</CardDescription></CardHeader>
          <CardContent>
            <form className="space-y-5" noValidate onSubmit={passwordForm.handleSubmit(handlePasswordSave)}>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2"><label htmlFor="currentPassword" className="text-sm font-medium">Mot de passe actuel</label><Input id="currentPassword" type="password" autoComplete="current-password" className="h-11" aria-invalid={Boolean(passwordForm.formState.errors.currentPassword)} {...passwordForm.register("currentPassword")} />{passwordForm.formState.errors.currentPassword && <p role="alert" className="text-sm text-destructive">{passwordForm.formState.errors.currentPassword.message}</p>}</div>
                <div className="space-y-2"><label htmlFor="newPassword" className="text-sm font-medium">Nouveau mot de passe</label><Input id="newPassword" type="password" autoComplete="new-password" className="h-11" aria-invalid={Boolean(passwordForm.formState.errors.newPassword)} {...passwordForm.register("newPassword")} />{passwordForm.formState.errors.newPassword && <p role="alert" className="text-sm text-destructive">{passwordForm.formState.errors.newPassword.message}</p>}</div>
                <div className="space-y-2"><label htmlFor="confirmPassword" className="text-sm font-medium">Confirmer le nouveau mot de passe</label><Input id="confirmPassword" type="password" autoComplete="new-password" className="h-11" aria-invalid={Boolean(passwordForm.formState.errors.confirmPassword)} {...passwordForm.register("confirmPassword")} />{passwordForm.formState.errors.confirmPassword && <p role="alert" className="text-sm text-destructive">{passwordForm.formState.errors.confirmPassword.message}</p>}</div>
              </div>
              <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between"><p role={passwordError ? "alert" : "status"} className={passwordError ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>{passwordMessage}</p><Button type="submit" size="lg" variant="outline" disabled={isChangingPassword} className="shrink-0 cursor-pointer"><LockKeyhole />{isChangingPassword ? "Modification…" : "Modifier le mot de passe"}</Button></div>
            </form>
          </CardContent>
        </Card>

        <NotificationPreferencesCard />
      </div>
    </main>
  );
}
