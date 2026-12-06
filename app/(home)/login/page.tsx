"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ClipboardCheck,
  Eye,
  EyeOff,
  LogIn,
} from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { loginUser } from "@/actions/auth.actions";
import { loginSchema, type LoginFormValues } from "@/schemas/login.schema";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { loginError, logoutError, status } = useAppSelector(
    (state) => state.auth,
  );
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
    mode: "onBlur",
  });

  async function handleLogin(values: LoginFormValues) {
    const result = await dispatch(loginUser(values));

    if (loginUser.fulfilled.match(result)) {
      toast.success("Connexion réussie.");
      router.replace(
        result.payload.user.role === "employee"
          ? "/employee/dashboard"
          : "/admin/dashboard",
      );
    }
  }

  return (
    <main
      className="flex min-h-svh items-center justify-center bg-muted/40 px-4 py-10"
      style={{ fontFamily: "var(--font-geist-sans)" }}
    >
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Retour au pointage
        </Link>

        <Card className="border-border/70 shadow-lg shadow-black/5">
          <CardHeader className="gap-4 border-b bg-muted/20 pb-5">
            <div className="flex items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <ClipboardCheck className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 space-y-1">
                <CardTitle className="text-xl">
                  Connexion
                </CardTitle>
                <CardDescription>Présence · Espace personnel</CardDescription>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Connectez-vous pour accéder à votre espace personnel.
            </p>
          </CardHeader>

          <CardContent>
            <form
              className="space-y-6"
              noValidate
              onSubmit={handleSubmit(handleLogin)}
            >
              <div className="space-y-2.5">
                <label htmlFor="email" className="text-sm font-semibold">
                  Adresse e-mail
                </label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  placeholder="nom@entreprise.com"
                  className="h-12 rounded-lg px-3 text-base"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  {...register("email")}
                />
                {errors.email && (
                  <p
                    id="email-error"
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                <label htmlFor="password" className="text-sm font-semibold">
                  Mot de passe
                </label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Mot de passe"
                    className="h-12 rounded-lg px-3 pr-12 text-base"
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={
                      errors.password ? "password-error" : undefined
                    }
                    {...register("password")}
                  />
                  <button
                    type="button"
                    className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={
                      showPassword
                        ? "Masquer le mot de passe"
                        : "Afficher le mot de passe"
                    }
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((visible) => !visible)}
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p
                    id="password-error"
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {errors.password.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="h-12 w-full text-base font-semibold"
                size="lg"
                disabled={isSubmitting || status === "loading"}
              >
                <LogIn aria-hidden="true" />
                Se connecter
              </Button>

              {loginError && (
                <p
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {loginError}
                </p>
              )}
              {logoutError && (
                <p role="status" className="text-sm text-muted-foreground">
                  La session locale est fermée, mais la déconnexion serveur a
                  échoué : {logoutError}
                </p>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
