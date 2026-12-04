"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Bell, Info, LockKeyhole, Save, UserRound } from "lucide-react";
import { useForm } from "react-hook-form";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAppSelector } from "@/hooks/redux";
import {
  adminPasswordSchema,
  adminProfileSchema,
  type AdminPasswordFormValues,
  type AdminProfileFormValues,
} from "@/schemas/admin-settings.schema";

const notificationOptions = [
  {
    id: "missingAttendance",
    label: "Pointage manquant",
    description: "Être averti lorsqu’un employé n’a pas pointé.",
  },
  {
    id: "outsidePerimeter",
    label: "Pointage hors périmètre",
    description: "Être averti lorsqu’un pointage est hors du site autorisé.",
  },
  {
    id: "systemUpdates",
    label: "Alertes administratives",
    description: "Recevoir les alertes importantes liées à la gestion.",
  },
] as const;

type NotificationPreference = (typeof notificationOptions)[number]["id"];

const initialNotificationPreferences: Record<NotificationPreference, boolean> = {
  missingAttendance: true,
  outsidePerimeter: true,
  systemUpdates: true,
};

export function AdminAccountSettings() {
  const user = useAppSelector((state) => state.auth.user);
  const [profileMessage, setProfileMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [notificationMessage, setNotificationMessage] = useState("");
  const [notifications, setNotifications] = useState(
    initialNotificationPreferences,
  );
  const displayName =
    [user?.name, user?.last_name].filter(Boolean).join(" ") ||
    "Administrateur";
  const initials =
    `${user?.name?.trim().charAt(0) ?? ""}${user?.last_name?.trim().charAt(0) ?? ""}`.toUpperCase() ||
    "AD";

  const profileForm = useForm<AdminProfileFormValues>({
    resolver: zodResolver(adminProfileSchema),
    defaultValues: {
      fullName: displayName,
      email: user?.email ?? "",
    },
    mode: "onBlur",
  });

  const passwordForm = useForm<AdminPasswordFormValues>({
    resolver: zodResolver(adminPasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    mode: "onBlur",
  });

  function handleProfileSave() {
    setProfileMessage(
      "Aucun changement n’a été enregistré : l’API de profil n’est pas encore connectée.",
    );
  }

  function handlePasswordSave() {
    setPasswordMessage(
      "Le mot de passe n’a pas été modifié : l’API de sécurité n’est pas encore connectée.",
    );
    passwordForm.reset();
  }

  function handleNotificationSave() {
    setNotificationMessage(
      "Ces préférences sont visibles dans cette maquette, mais ne sont pas enregistrées.",
    );
  }

  function toggleNotification(id: NotificationPreference) {
    setNotifications((current) => ({ ...current, [id]: !current[id] }));
    setNotificationMessage("");
  }

  return (
    <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-10 md:px-6">
      <div className="w-full space-y-6">
        <header className="space-y-2">
          <p className="text-sm font-medium text-primary">
            Espace administrateur
          </p>
          <h1 className="text-2xl font-bold tracking-tight">
            Profil et paramètres
          </h1>
          <p className="text-muted-foreground">
            Gérez vos informations, votre sécurité et vos préférences.
          </p>
        </header>

        <div
          role="note"
          className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm"
        >
          <Info
            className="mt-0.5 size-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <p className="text-muted-foreground">
            Cette interface est une maquette : aucun profil, mot de passe ou
            réglage n’est envoyé ni enregistré. L’API backend devra être
            connectée pour activer la sauvegarde.
          </p>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center gap-4 space-y-0">
            <Avatar size="lg" className="bg-primary text-primary-foreground">
              <AvatarFallback className="bg-primary font-semibold text-primary-foreground">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <CardTitle>{displayName}</CardTitle>
              <CardDescription>
                {user?.email ?? "Compte administrateur connecté"}
              </CardDescription>
            </div>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <UserRound className="size-5 text-primary" aria-hidden="true" />
              <CardTitle>Informations du profil</CardTitle>
            </div>
            <CardDescription>
              Modifiez le nom et l’adresse e-mail de votre compte.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-5"
              noValidate
              onSubmit={profileForm.handleSubmit(handleProfileSave)}
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="fullName" className="text-sm font-medium">
                    Nom complet
                  </label>
                  <Input
                    id="fullName"
                    autoComplete="name"
                    placeholder="Votre nom complet"
                    className="h-11"
                    aria-invalid={Boolean(profileForm.formState.errors.fullName)}
                    aria-describedby={
                      profileForm.formState.errors.fullName
                        ? "fullName-error"
                        : undefined
                    }
                    {...profileForm.register("fullName")}
                  />
                  {profileForm.formState.errors.fullName && (
                    <p
                      id="fullName-error"
                      role="alert"
                      className="text-sm text-destructive"
                    >
                      {profileForm.formState.errors.fullName.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="profileEmail" className="text-sm font-medium">
                    Adresse e-mail
                  </label>
                  <Input
                    id="profileEmail"
                    type="email"
                    autoComplete="email"
                    placeholder="nom@entreprise.com"
                    className="h-11"
                    aria-invalid={Boolean(profileForm.formState.errors.email)}
                    aria-describedby={
                      profileForm.formState.errors.email
                        ? "profileEmail-error"
                        : undefined
                    }
                    {...profileForm.register("email")}
                  />
                  {profileForm.formState.errors.email && (
                    <p
                      id="profileEmail-error"
                      role="alert"
                      className="text-sm text-destructive"
                    >
                      {profileForm.formState.errors.email.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p role="status" className="text-sm text-muted-foreground">
                  {profileMessage}
                </p>
                <Button type="submit" size="lg" className="shrink-0">
                  <Save aria-hidden="true" />
                  Enregistrer le profil
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <LockKeyhole
                className="size-5 text-primary"
                aria-hidden="true"
              />
              <CardTitle>Sécurité</CardTitle>
            </div>
            <CardDescription>
              Changez le mot de passe de votre compte administrateur.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-5"
              noValidate
              onSubmit={passwordForm.handleSubmit(handlePasswordSave)}
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <label
                    htmlFor="currentPassword"
                    className="text-sm font-medium"
                  >
                    Mot de passe actuel
                  </label>
                  <Input
                    id="currentPassword"
                    type="password"
                    autoComplete="current-password"
                    className="h-11"
                    aria-invalid={Boolean(
                      passwordForm.formState.errors.currentPassword,
                    )}
                    aria-describedby={
                      passwordForm.formState.errors.currentPassword
                        ? "currentPassword-error"
                        : undefined
                    }
                    {...passwordForm.register("currentPassword")}
                  />
                  {passwordForm.formState.errors.currentPassword && (
                    <p
                      id="currentPassword-error"
                      role="alert"
                      className="text-sm text-destructive"
                    >
                      {
                        passwordForm.formState.errors.currentPassword
                          .message
                      }
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="newPassword" className="text-sm font-medium">
                    Nouveau mot de passe
                  </label>
                  <Input
                    id="newPassword"
                    type="password"
                    autoComplete="new-password"
                    className="h-11"
                    aria-invalid={Boolean(
                      passwordForm.formState.errors.newPassword,
                    )}
                    aria-describedby={
                      passwordForm.formState.errors.newPassword
                        ? "newPassword-error"
                        : undefined
                    }
                    {...passwordForm.register("newPassword")}
                  />
                  {passwordForm.formState.errors.newPassword && (
                    <p
                      id="newPassword-error"
                      role="alert"
                      className="text-sm text-destructive"
                    >
                      {passwordForm.formState.errors.newPassword.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="confirmPassword"
                    className="text-sm font-medium"
                  >
                    Confirmer le nouveau mot de passe
                  </label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    className="h-11"
                    aria-invalid={Boolean(
                      passwordForm.formState.errors.confirmPassword,
                    )}
                    aria-describedby={
                      passwordForm.formState.errors.confirmPassword
                        ? "confirmPassword-error"
                        : undefined
                    }
                    {...passwordForm.register("confirmPassword")}
                  />
                  {passwordForm.formState.errors.confirmPassword && (
                    <p
                      id="confirmPassword-error"
                      role="alert"
                      className="text-sm text-destructive"
                    >
                      {
                        passwordForm.formState.errors.confirmPassword
                          .message
                      }
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p role="status" className="text-sm text-muted-foreground">
                  {passwordMessage}
                </p>
                <Button type="submit" size="lg" variant="outline" className="shrink-0">
                  <LockKeyhole aria-hidden="true" />
                  Modifier le mot de passe
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="size-5 text-primary" aria-hidden="true" />
              <CardTitle>Préférences de notifications</CardTitle>
            </div>
            <CardDescription>
              Choisissez les alertes administratives à afficher.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={(event) => {
              event.preventDefault();
              handleNotificationSave();
            }}>
              <div className="divide-y">
                {notificationOptions.map((option) => (
                  <label
                    key={option.id}
                    htmlFor={option.id}
                    className="flex cursor-pointer items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <span className="space-y-1">
                      <span className="block text-sm font-medium">
                        {option.label}
                      </span>
                      <span className="block text-sm text-muted-foreground">
                        {option.description}
                      </span>
                    </span>
                    <input
                      id={option.id}
                      type="checkbox"
                      checked={notifications[option.id]}
                      onChange={() => toggleNotification(option.id)}
                      className="mt-1 size-4 shrink-0 accent-primary"
                    />
                  </label>
                ))}
              </div>

              <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p role="status" className="text-sm text-muted-foreground">
                  {notificationMessage}
                </p>
                <Button type="submit" size="lg" variant="outline" className="shrink-0">
                  <Save aria-hidden="true" />
                  Enregistrer les préférences
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
