import { NextRequest, NextResponse } from "next/server";

import { getBackendApiUrl } from "@/config/api";
import { AUTH_TOKEN_COOKIE } from "@/config/auth";

export async function POST(request: NextRequest) {
  const token = request.cookies.get(AUTH_TOKEN_COOKIE)?.value;

  if (!token) {
    return NextResponse.json({ message: "Déconnexion réussie." });
  }

  let upstream: Response;

  try {
    upstream = await fetch(getBackendApiUrl("/logout"), {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });
  } catch {
    const response = NextResponse.json(
      { message: "Session locale fermée, mais l’API est injoignable." },
      { status: 502 },
    );
    response.cookies.delete(AUTH_TOKEN_COOKIE);
    return response;
  }

  let responseBody: unknown;

  try {
    responseBody = await upstream.json();
  } catch {
    const response = NextResponse.json(
      { message: "Session locale fermée, réponse API invalide." },
      { status: 502 },
    );
    response.cookies.delete(AUTH_TOKEN_COOKIE);
    return response;
  }

  const response = NextResponse.json(responseBody, {
    status: upstream.status,
  });
  response.cookies.delete(AUTH_TOKEN_COOKIE);

  return response;
}
