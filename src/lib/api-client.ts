/**
 * Browser HTTP client — Milisen Narváez.
 * Used by TanStack Query and forms. Converts network and API failures into readable ApiError messages (RF-10).
 */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: { field: string; message: string }[],
  ) {
    super(message);
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...options,
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", ...options.headers },
    });
  } catch {
    throw new ApiError(0, "No connection. Check your internet connection and try again.");
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const messages: Record<number, string> = {
      401: "Your session expired. Sign in again.",
      403: "You do not have permission to perform this action.",
      429: "Too many requests. Wait a moment.",
    };
    throw new ApiError(response.status, data.error ?? messages[response.status] ?? "An error occurred.", data.fields);
  }
  return data as T;
}

export const sendJson = <T>(path: string, method: "POST" | "PATCH" | "DELETE", body?: unknown) =>
  api<T>(path, { method: method, body: body === undefined ? undefined : JSON.stringify(body) });
