import { getSession, clearSession } from "./session";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ??
  "http://localhost:8000";

export class ApiError extends Error {
  constructor(
    public status: number,
    public detail: string
  ) {
    super(detail);
    this.name = "ApiError";
  }
}

export interface FetchOptions {
  method?: string;
  body?: unknown;
  token?: string | null;
  skipAuthRedirect?: boolean;
  /** Batalkan permintaan setelah sekian ms (hindari UI menggantung). */
  timeoutMs?: number;
}

function parseDetail(data: unknown): string {
  if (typeof data === "string") return data;
  if (data && typeof data === "object" && "detail" in data) {
    const detail = (data as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      return detail
        .map((d) =>
          typeof d === "object" && d && "msg" in d
            ? String((d as { msg: unknown }).msg)
            : String(d)
        )
        .join("; ");
    }
  }
  return "Permintaan gagal";
}

export async function apiFetch<T>(
  path: string,
  options: FetchOptions = {}
): Promise<T> {
  const {
    method = "GET",
    body,
    token,
    skipAuthRedirect = false,
    timeoutMs,
  } = options;

  const authToken = token ?? getSession()?.access_token;
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal: timeoutMs !== undefined ? AbortSignal.timeout(timeoutMs) : undefined,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  let data: unknown;
  const text = await res.text();
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    if (
      res.status === 401 &&
      !skipAuthRedirect &&
      typeof window !== "undefined"
    ) {
      clearSession();
      window.location.href = "/admin/login";
    }
    throw new ApiError(res.status, parseDetail(data));
  }

  return data as T;
}

export function getApiBaseUrl(): string {
  return API_BASE;
}
