"use client";

import { useState, type FormEvent } from "react";
import { Save, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getQueryErrorMessage } from "@/lib/query-error";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { updateAuthUser } from "@/slice/auth.slice";
import { useResendEmailVerificationMutation, useUpdateMyProfileMutation } from "@/services/admin-api";

export function EmployeeProfileForm() {
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();
  const [updateProfile, { isLoading }] = useUpdateMyProfileMutation();
  const [resendVerification, { isLoading: isSendingVerification }] = useResendEmailVerificationMutation();
  const [photo, setPhoto] = useState<File | null>(null);

  if (!user) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    if (photo) form.set("photo", photo);
    try {
      const response = await updateProfile(form).unwrap();
      dispatch(updateAuthUser(response.data));
      setPhoto(null);
      toast.success("Votre profil a été mis à jour.");
    } catch (error) {
      toast.error(getQueryErrorMessage(error, "Impossible de mettre à jour votre profil."));
    }
  }

  return (
    <form className="space-y-4" onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2 text-sm font-medium">Prénom<Input name="name" required maxLength={255} defaultValue={user.name} /></label>
        <label className="space-y-2 text-sm font-medium">Nom<Input name="last_name" required maxLength={255} defaultValue={user.last_name} /></label>
        <label className="space-y-2 text-sm font-medium">Téléphone<Input name="phone" type="tel" maxLength={30} defaultValue={user.phone ?? ""} placeholder="+229…" /></label>
        <label className="space-y-2 text-sm font-medium">Date de naissance<Input name="birth_date" type="date" defaultValue={user.birth_date ?? ""} /></label>
        <label className="space-y-2 text-sm font-medium sm:col-span-2">Adresse<textarea name="address" maxLength={2000} rows={2} defaultValue={user.address ?? ""} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" /></label>
        <label className="space-y-2 text-sm font-medium sm:col-span-2">Photo de profil <span className="font-normal text-muted-foreground">(JPG, PNG ou WebP, 5 Mo maximum)</span><span className="flex items-center gap-2 rounded-lg border border-input px-3 py-2"><Upload className="size-4" /><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setPhoto(event.target.files?.[0] ?? null)} className="w-full cursor-pointer text-sm" /></span></label>
      </div>
      <p className="text-xs text-muted-foreground">Adresse e-mail, service et poste : contactez l’administration pour les modifier.</p>
      <Button type="submit" disabled={isLoading} className="cursor-pointer"><Save />{isLoading ? "Enregistrement…" : "Enregistrer le profil"}</Button>
      {user.email_verified_at === null && <div className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3"><p className="flex-1 text-sm text-muted-foreground">Votre adresse e-mail n’est pas vérifiée.</p><Button type="button" variant="outline" disabled={isSendingVerification} onClick={() => void resendVerification().unwrap().then((result) => toast.success(result.message)).catch((error) => toast.error(getQueryErrorMessage(error, "Impossible d’envoyer le lien de vérification.")))} className="cursor-pointer">{isSendingVerification ? "Envoi…" : "Renvoyer le lien de vérification"}</Button></div>}
    </form>
  );
}
