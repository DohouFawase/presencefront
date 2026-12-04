import { NextRequest, NextResponse } from "next/server";

import { getBackendApiUrl } from "@/config/api";
import { AUTH_TOKEN_COOKIE } from "@/config/auth";
import { backendMeResponseSchema } from "@/schemas/auth.schema";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(AUTH_TOKEN_COOKIE)?.value;

  if (!token) {
    return NextResponse.json(
      { message: "Session absente. Veuillez vous reconnecter." },
      { status: 401 },
    );
  }

  let upstream: Response;

  try {
    upstream = await fetch(getBackendApiUrl("/me"), {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { message: "Impossible de vérifier la session auprès du serveur API." },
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
    const response = NextResponse.json(responseBody, {
      status: upstream.status,
    });

    if (upstream.status === 401 || upstream.status === 403) {
      response.cookies.delete(AUTH_TOKEN_COOKIE);
    }

    return response;
  }

  const currentUser = backendMeResponseSchema.safeParse(responseBody);

  if (!currentUser.success) {
    return NextResponse.json(
      { message: "La réponse utilisateur du serveur API est invalide." },
      { status: 502 },
    );
  }

  if (!currentUser.data.user.is_active) {
    const response = NextResponse.json(
      { message: "Ce compte est désactivé." },
      { status: 403 },
    );
    response.cookies.delete(AUTH_TOKEN_COOKIE);
    return response;
  }

  return NextResponse.json({ user: currentUser.data.user });
}
