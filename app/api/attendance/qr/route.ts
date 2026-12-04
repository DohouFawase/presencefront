import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { getBackendApiUrl } from "@/config/api";

const qrAttendanceSchema = z.object({
  action: z.enum(["arrival", "departure"]),
  badge_token: z.string().regex(/^[a-f0-9]{64}$/),
});

function getKioskToken() {
  const token = process.env.ATTENDANCE_KIOSK_TOKEN;
  return token && /^[a-f0-9]{64}$/.test(token) ? token : null;
}

export async function GET() {
  return NextResponse.json({ configured: Boolean(getKioskToken()) });
}

export async function POST(request: NextRequest) {
  const kioskToken = getKioskToken();

  if (!kioskToken) {
    return NextResponse.json(
      { message: "La clé de cette borne n’est pas configurée côté serveur." },
      { status: 503 },
    );
  }

  let requestBody: unknown;

  try {
    requestBody = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Le contenu de la requête doit être un JSON valide." },
      { status: 400 },
    );
  }

  const input = qrAttendanceSchema.safeParse(requestBody);

  if (!input.success) {
    return NextResponse.json(
      { message: "Le code QR fourni est invalide." },
      { status: 422 },
    );
  }

  const endpoint =
    input.data.action === "arrival"
      ? "/v1/attendance/qr/check-in"
      : "/v1/attendance/qr/check-out";

  let backendUrl: URL;

  try {
    backendUrl = getBackendApiUrl(endpoint);
  } catch {
    return NextResponse.json(
      { message: "L’URL du serveur API n’est pas configurée." },
      { status: 503 },
    );
  }

  let upstream: Response;

  try {
    upstream = await fetch(backendUrl, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      body: JSON.stringify({
        badge_token: input.data.badge_token,
        kiosk_token: kioskToken,
      }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { message: "Impossible de joindre le serveur API." },
      { status: 502 },
    );
  }

  let responseBody: unknown;
  const contentType = upstream.headers.get("content-type") ?? "type inconnu";

  try {
    responseBody = await upstream.json();
  } catch {
    return NextResponse.json(
      {
        message: `Le serveur API a renvoyé une réponse non JSON (HTTP ${upstream.status}, ${contentType}). Vérifiez l’URL et l’état du serveur API.`,
      },
      { status: 502 },
    );
  }

  return NextResponse.json(responseBody, { status: upstream.status });
}
