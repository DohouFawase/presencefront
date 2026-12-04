export function getQueryErrorMessage(
  error: unknown,
  fallback: string,
) {
  if (typeof error !== "object" || error === null) {
    return fallback;
  }

  if ("status" in error) {
    const queryError = error as { data?: unknown; status: unknown };
    const data = queryError.data;

    if (
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof data.message === "string"
    ) {
      return data.message;
    }

    if (typeof data === "string" && data.length > 0) {
      return data;
    }

    return `La requête a échoué (${String(queryError.status)}).`;
  }

  if ("message" in error && typeof error.message === "string") {
    return error.message;
  }

  return fallback;
}
