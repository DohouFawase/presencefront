"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BrowserQRCodeReader,
  type IScannerControls,
} from "@zxing/browser";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Check,
  Clock3,
  LogIn,
  LogOut,
  QrCode,
  RotateCcw,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

type AttendanceAction = "arrival" | "departure";

const actionLabels: Record<AttendanceAction, string> = {
  arrival: "Arrivée",
  departure: "Départ",
};

function getResponseMessage(value: unknown, fallback: string) {
  if (
    typeof value === "object" &&
    value !== null &&
    "message" in value &&
    typeof value.message === "string"
  ) {
    return value.message;
  }

  return fallback;
}

function getWorkSiteName(value: unknown) {
  if (
    typeof value !== "object" ||
    value === null ||
    !("data" in value) ||
    typeof value.data !== "object" ||
    value.data === null ||
    !("work_site" in value.data) ||
    typeof value.data.work_site !== "object" ||
    value.data.work_site === null ||
    !("name" in value.data.work_site) ||
    typeof value.data.work_site.name !== "string"
  ) {
    return null;
  }

  return value.data.work_site.name;
}

function getEmployeeName(value: unknown) {
  if (
    typeof value !== "object" ||
    value === null ||
    !("employee" in value) ||
    typeof value.employee !== "object" ||
    value.employee === null ||
    !("name" in value.employee) ||
    typeof value.employee.name !== "string"
  ) {
    return null;
  }

  const lastName =
    "last_name" in value.employee &&
    typeof value.employee.last_name === "string"
      ? value.employee.last_name
      : "";

  return `${value.employee.name} ${lastName}`.trim();
}

export default function CheckInPage() {
  const [action, setAction] = useState<AttendanceAction>("arrival");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [kioskConfigured, setKioskConfigured] = useState<boolean | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [workSiteName, setWorkSiteName] = useState<string | null>(null);
  const [employeeName, setEmployeeName] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerControlsRef = useRef<IScannerControls | null>(null);
  const scanInProgressRef = useRef(false);

  useEffect(() => {
    let active = true;

    void fetch("/api/attendance/qr", { cache: "no-store" })
      .then(async (response) => {
        const body: unknown = await response.json();

        if (
          !response.ok ||
          typeof body !== "object" ||
          body === null ||
          !("configured" in body) ||
          typeof body.configured !== "boolean"
        ) {
          throw new Error(
            getResponseMessage(
              body,
              "Impossible de vérifier la configuration de la borne.",
            ),
          );
        }

        if (active) {
          setKioskConfigured(body.configured);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setScanError(
            error instanceof Error
              ? error.message
              : "Impossible de vérifier la configuration de la borne.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const submitBadgeToken = useCallback(
    async (badgeToken: string) => {
      if (!/^[a-f0-9]{64}$/.test(badgeToken)) {
        setScanError("Le QR scanné ne correspond pas à un badge employé.");
        return;
      }

      setIsSubmitting(true);
      setScanError(null);
      setScanMessage(null);

      try {
        const response = await fetch("/api/attendance/qr", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            badge_token: badgeToken,
          }),
          cache: "no-store",
        });
        const body: unknown = await response.json();

        if (!response.ok) {
          throw new Error(
            getResponseMessage(body, "Le pointage n’a pas été accepté."),
          );
        }

        setScanMessage(
          getResponseMessage(body, `Pointage ${actionLabels[action].toLowerCase()} enregistré.`),
        );
        setWorkSiteName(getWorkSiteName(body));
        setEmployeeName(getEmployeeName(body));
      } catch (error) {
        setScanError(
          error instanceof Error
            ? error.message
            : "Impossible d’enregistrer le pointage.",
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [action],
  );

  useEffect(() => {
    if (!cameraOpen || !videoRef.current) {
      return;
    }

    let active = true;
    let controls: IScannerControls | null = null;
    const reader = new BrowserQRCodeReader();

    void reader
      .decodeFromConstraints(
        {
          audio: false,
          video: { facingMode: { ideal: "environment" } },
        },
        videoRef.current,
        (result, _error, scannerControls) => {
          if (!result || scanInProgressRef.current) {
            return;
          }

          scanInProgressRef.current = true;
          scannerControls.stop();
          setCameraOpen(false);
          void submitBadgeToken(result.getText()).finally(() => {
            scanInProgressRef.current = false;
          });
        },
      )
      .then((startedControls) => {
        controls = startedControls;
        scannerControlsRef.current = startedControls;

        if (!active) {
          startedControls.stop();
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setCameraOpen(false);
          setScanError(
            error instanceof Error
              ? `Impossible d’ouvrir la caméra : ${error.message}`
              : "Impossible d’ouvrir la caméra. Vérifiez son autorisation dans le navigateur.",
          );
        }
      });

    return () => {
      active = false;
      controls?.stop();
      scannerControlsRef.current?.stop();
      scannerControlsRef.current = null;
    };
  }, [cameraOpen, submitBadgeToken]);

  function chooseAction(nextAction: AttendanceAction) {
    if (isSubmitting || cameraOpen) {
      return;
    }

    setAction(nextAction);
    setScanError(null);
    setScanMessage(null);
  }

  function startCamera() {
    setScanError(null);
    setScanMessage(null);
    setCameraOpen(true);
  }

  function restartScan() {
    setScanError(null);
    setScanMessage(null);
  }

  return (
    <main className="min-h-svh bg-muted/40">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Retour
          </Link>
          <Button
            render={<Link href="/login" />}
            nativeButton={false}
            variant="outline"
            size="sm"
            className="gap-2 border-primary/20 bg-primary/5 px-4 font-medium text-primary shadow-sm transition-all hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
          >
            <LogIn className="size-4" aria-hidden="true" />
            Connexion
          </Button>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)] lg:py-12">
        <section className="space-y-6">
          <div className="space-y-2">
            <p className="text-sm font-medium text-primary">Pointage employé</p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Enregistrer une présence
            </h1>
            <p className="max-w-xl text-muted-foreground">
              Choisissez le type de pointage, puis présentez votre badge QR
              devant la borne.
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Votre pointage</CardTitle>
              <CardDescription>
                Sélectionnez une action avant le scan.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-6">
              <div
                className="grid grid-cols-2 gap-2 rounded-xl bg-muted p-1"
                aria-label="Type de pointage"
              >
                <Button
                  type="button"
                  variant={action === "arrival" ? "default" : "ghost"}
                  className="h-10 justify-center"
                  aria-pressed={action === "arrival"}
                  disabled={cameraOpen || isSubmitting}
                  onClick={() => chooseAction("arrival")}
                >
                  <LogIn aria-hidden="true" />
                  Arrivée
                </Button>
                <Button
                  type="button"
                  variant={action === "departure" ? "default" : "ghost"}
                  className="h-10 justify-center"
                  aria-pressed={action === "departure"}
                  disabled={cameraOpen || isSubmitting}
                  onClick={() => chooseAction("departure")}
                >
                  <LogOut aria-hidden="true" />
                  Départ
                </Button>
              </div>

              {scanMessage ? (
                <div
                  role="status"
                  className="flex min-h-64 flex-col items-center justify-center rounded-xl border bg-background px-6 py-10 text-center"
                >
                  <span className="flex size-16 items-center justify-center rounded-full bg-status-success text-status-success-foreground">
                    <Check className="size-8" aria-hidden="true" />
                  </span>
                  <Badge variant="secondary" className="mt-4 gap-1">
                    <BadgeCheck aria-hidden="true" />
                    Confirmé par le serveur
                  </Badge>
                  <h2 className="mt-3 text-lg font-semibold">
                    {actionLabels[action]} enregistrée
                  </h2>
                  <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                    {scanMessage}
                  </p>
                  <Button
                    className="mt-5"
                    render={<Link href="/login" />}
                    nativeButton={false}
                  >
                    <LogIn aria-hidden="true" />
                    Accéder à mon espace
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-2"
                    onClick={restartScan}
                  >
                    <RotateCcw aria-hidden="true" />
                    Nouveau pointage
                  </Button>
                </div>
              ) : (
                <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border-2 border-dashed bg-background px-6 py-8 text-center">
                  {cameraOpen ? (
                    <>
                      <video
                        ref={videoRef}
                        className="aspect-video w-full max-w-lg rounded-lg bg-black object-cover"
                        aria-label="Aperçu de la caméra pour scanner le badge"
                        autoPlay
                        muted
                        playsInline
                      />
                      <p className="mt-4 text-sm text-muted-foreground">
                        Placez le badge QR dans le cadre de la caméra.
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        className="mt-4"
                        onClick={() => setCameraOpen(false)}
                      >
                        Annuler le scan
                      </Button>
                    </>
                  ) : (
                    <>
                      <span className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                        <QrCode className="size-8" aria-hidden="true" />
                      </span>
                      <h2 className="mt-5 text-lg font-semibold">
                        {isSubmitting ? "Enregistrement…" : "Scannez votre badge"}
                      </h2>
                      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                        La caméra lira le QR et le serveur vérifiera le badge,
                        l’horaire et la borne avant d’enregistrer le pointage.
                      </p>
                      <Button
                        type="button"
                        size="lg"
                        className="mt-6"
                        disabled={!kioskConfigured || isSubmitting}
                        onClick={startCamera}
                      >
                        <QrCode aria-hidden="true" />
                        {isSubmitting ? "Enregistrement…" : "Activer la caméra"}
                      </Button>
                      {kioskConfigured === false && (
                        <p role="alert" className="mt-3 text-sm text-destructive">
                          Configurez la clé de borne sur le serveur avant de
                          commencer.
                        </p>
                      )}
                    </>
                  )}
                  {scanError && (
                    <p
                      role="alert"
                      className="mt-4 max-w-md text-sm text-destructive"
                    >
                      {scanError}
                    </p>
                  )}
                </div>
              )}
            </CardContent>

            
          </Card>
        </section>

        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="size-4 text-primary" aria-hidden="true" />
                Borne de pointage
              </CardTitle>
              <CardDescription>
                État de la configuration de la borne.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3">
                <span className="flex size-10 items-center justify-center rounded-lg bg-background">
                  <Building2
                    className="size-5 text-muted-foreground"
                    aria-hidden="true"
                  />
                </span>
                <div>
                  <p className="text-sm font-medium">
                    {workSiteName ?? "Borne QR"}
                  </p>
                  {employeeName && (
                    <p className="text-xs text-muted-foreground">
                      Dernier salarié pointé : {employeeName}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {kioskConfigured === null
                      ? "Vérification de la configuration…"
                      : kioskConfigured
                        ? "Clé de borne configurée"
                        : "Configuration requise côté serveur"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Comment pointer ?</CardTitle>
              <CardDescription>
                Trois étapes pour enregistrer votre présence.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  1
                </span>
                <p className="pt-1 text-sm text-muted-foreground">
                  Sélectionnez arrivée ou départ.
                </p>
              </div>
              <Separator />
              <div className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  2
                </span>
                <p className="pt-1 text-sm text-muted-foreground">
                  Autorisez la caméra et présentez votre badge QR.
                </p>
              </div>
              <Separator />
              <div className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  3
                </span>
                <p className="pt-1 text-sm text-muted-foreground">
                  Attendez la confirmation du serveur.
                </p>
              </div>
            </CardContent>
          </Card>

          <p className="flex items-center justify-center gap-2 px-2 text-xs text-muted-foreground">
            <Clock3 className="size-3.5" aria-hidden="true" />
            En cas de problème, contactez votre administrateur.
          </p>
        </aside>
      </div>
    </main>
  );
}
