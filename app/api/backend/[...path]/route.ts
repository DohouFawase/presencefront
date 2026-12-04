import { NextRequest, NextResponse } from "next/server";

import { getBackendApiUrl } from "@/config/api";
import { AUTH_TOKEN_COOKIE } from "@/config/auth";

type BackendRouteContext = {
  params: Promise<{ path: string[] }>;
};

const isSafePathSegment = (segment: string) =>
  segment !== "." &&
  segment !== ".." &&
  /^[A-Za-z0-9._~-]+$/.test(segment);

async function proxyBackendRequest(
  request: NextRequest,
  context: BackendRouteContext,
) {
  const token = request.cookies.get(AUTH_TOKEN_COOKIE)?.value;

  if (!token) {
    return NextResponse.json(
      { message: "Session absente. Veuillez vous reconnecter." },
      { status: 401 },
    );
  }

  const { path } = await context.params;

  if (!path.length || path.some((segment) => !isSafePathSegment(segment))) {
    return NextResponse.json(
      { message: "Chemin API invalide." },
      { status: 400 },
    );
  }

  const backendUrl = getBackendApiUrl(path.map(encodeURIComponent).join("/"));
  backendUrl.search = request.nextUrl.search;

  const requestHeaders = new Headers({
    Accept: request.headers.get("accept") ?? "application/json",
    Authorization: `Bearer ${token}`,
  });
  const contentType = request.headers.get("content-type");

  if (contentType) {
    requestHeaders.set("Content-Type", contentType);
  }

  let upstream: Response;

  try {
    upstream = await fetch(backendUrl, {
      method: request.method,
      headers: requestHeaders,
      body:
        request.method === "GET" || request.method === "HEAD"
          ? undefined
          : await request.arrayBuffer(),
      cache: "no-store",
      redirect: "manual",
    });
  } catch {
    return NextResponse.json(
      { message: "Impossible de joindre le serveur API." },
      { status: 502 },
    );
  }

  const responseHeaders = new Headers({
    "Cache-Control": "no-store",
  });
  const upstreamContentType = upstream.headers.get("content-type");
  const contentDisposition = upstream.headers.get("content-disposition");

  if (upstreamContentType) {
    responseHeaders.set("Content-Type", upstreamContentType);
  }

  if (contentDisposition) {
    responseHeaders.set("Content-Disposition", contentDisposition);
  }

  const responseBody =
    upstream.status === 204 || upstream.status === 304
      ? null
      : await upstream.arrayBuffer();
  const response = new NextResponse(responseBody, {
    status: upstream.status,
    headers: responseHeaders,
  });

  if (upstream.status === 401) {
    response.cookies.delete(AUTH_TOKEN_COOKIE);
  }

  return response;
}

export const GET = proxyBackendRequest;
export const HEAD = proxyBackendRequest;
export const POST = proxyBackendRequest;
export const PUT = proxyBackendRequest;
export const PATCH = proxyBackendRequest;
export const DELETE = proxyBackendRequest;
