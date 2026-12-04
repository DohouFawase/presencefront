import { NextRequest, NextResponse } from "next/server";

import { getBackendApiUrl } from "@/config/api";
import { AUTH_TOKEN_COOKIE, getAuthCookieOptions } from "@/config/auth";
import { backendLoginResponseSchema } from "@/schemas/auth.schema";
import { loginSchema } from "@/schemas/login.schema";

export async function POST(request: NextRequest) {
  let requestBody: unknown;

  try {
    requestBody = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Le contenu de la requête doit être un JSON valide." },
      { status: 400 },
    );
  }

  const credentials = loginSchema.safeParse(requestBody);

  if (!credentials.success) {
    return NextResponse.json(
      {
        message: "Les identifiants fournis sont invalides.",
        errors: credentials.error.flatten().fieldErrors,
      },
      { status: 422 },
    );
  }

  let upstream: Response;

  try {
    upstream = await fetch(getBackendApiUrl("/login"), {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(credentials.data),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { message: "Impossible de joindre le serveur API." },
      { status: 502 },
    );
  }

  let responseBody: unknown;

  try {
    responseBody = await upstream.json();
  } catch {
    return NextResponse.json(
      { message: "La réponse du serveur API n’est pas un JSON valide." },
      { status: 502 },
    );
  }

  if (!upstream.ok) {
    return NextResponse.json(responseBody, { status: upstream.status });
  }

  const loginResponse = backendLoginResponseSchema.safeParse(responseBody);

  if (!loginResponse.success) {
    return NextResponse.json(
      { message: "La réponse de connexion du serveur API est invalide." },
      { status: 502 },
    );
  }

  if (!loginResponse.data.user.is_active) {
    return NextResponse.json(
      { message: "Ce compte est désactivé." },
      { status: 403 },
    );
  }

  const response = NextResponse.json({
    message: loginResponse.data.message,
    user: loginResponse.data.user,
    expires_in: loginResponse.data.expires_in,
  });

  response.cookies.set(
    AUTH_TOKEN_COOKIE,
    loginResponse.data.access_token,
    getAuthCookieOptions(loginResponse.data.expires_in),
  );

  return response;
}
