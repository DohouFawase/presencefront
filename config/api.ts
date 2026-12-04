import "server-only";

function getApiBaseUrl() {
  const apiBaseUrl = process.env.API_BASE_URL;

  if (!apiBaseUrl) {
    throw new Error("La variable API_BASE_URL n’est pas configurée.");
  }

  return apiBaseUrl.replace(/\/+$/, "");
}

export function getBackendApiUrl(path: string) {
  return new URL(
    `${getApiBaseUrl()}/${path.replace(/^\/+/, "")}`,
  );
}
