import axios from "axios";

type ApiErrorResponse = {
  message?: unknown;
  errors?: Record<string, string[]>;
};

export const apiClient = axios.create({
  baseURL: "/api/backend",
  timeout: 10_000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

export const authClient = axios.create({
  baseURL: "/api/auth",
  timeout: 10_000,
  withCredentials: true,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const responseData = error.response?.data;

    if (typeof responseData?.message === "string") {
      return responseData.message;
    }

    const validationMessage = responseData?.errors
      ? Object.values(responseData.errors)
          .flat()
          .find((message) => typeof message === "string")
      : undefined;

    if (validationMessage) {
      return validationMessage;
    }

    if (!error.response) {
      return "Impossible de joindre le serveur. Vérifiez que l’API est démarrée.";
    }
  }

  return error instanceof Error ? error.message : fallback;
}
