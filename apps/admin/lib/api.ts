const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL;

/**
 * Error carrying the HTTP status so callers can tell "you are signed out"
 * (401, handled globally by the auth provider) from "that request was
 * rejected" (400/403/429) and from "the server broke" (5xx, which must be shown
 * without leaking detail).
 */
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface ApiJsonResult<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

export async function apiFetch(
  path: string,
  options: RequestInit = {},
  accessToken?: string | null,
): Promise<Response> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  return fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    // The refresh token lives in an httpOnly cookie on the API origin, so
    // cross-origin credentialed requests are required for silent refresh.
    credentials: "include",
  });
}

/**
 * Performs a request and unwraps the `{ success, message, data }` envelope,
 * throwing an `ApiError` on any non-2xx or `success: false` response.
 *
 * The old code left every failure to the caller, and no caller checked: an
 * outage rendered as an empty table.
 */
export async function apiJson<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string | null,
): Promise<T> {
  const res = await apiFetch(path, options, accessToken);

  let payload: ApiJsonResult<T> | null = null;
  try {
    payload = (await res.json()) as ApiJsonResult<T>;
  } catch {
    // Non-JSON body — proxy error page, empty 502, HTML from a bad gateway.
  }

  if (!res.ok || !payload?.success) {
    throw new ApiError(errorMessage(res, payload?.message), res.status);
  }

  return payload.data as T;
}

function errorMessage(res: Response, serverMessage?: string): string {
  if (serverMessage) return serverMessage;
  if (res.status === 429) {
    return "Too many requests — please wait a moment and try again.";
  }
  if (res.status >= 500) {
    return "The server could not complete that request. Please try again.";
  }
  return `Request failed (${res.status})`;
}
