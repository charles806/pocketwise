const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL;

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

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  return res;
}
