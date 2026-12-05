import { useAuth } from "@/store/auth";

export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
const BASE = "/api/v1";

function detail(d: any): string {
  if (!d) return "Request failed";
  if (typeof d.detail === "string") return d.detail;
  if (Array.isArray(d.detail)) return d.detail.map((e: any) => `${(e.loc || []).slice(1).join(".")}: ${e.msg}`).join("; ");
  return "Request failed";
}

async function req<T>(method: string, path: string, body?: unknown, form?: FormData): Promise<T> {
  const token = useAuth.getState().token;
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  let res: Response;
  try {
    res = await fetch(BASE + path, { method, headers, body: form ?? (body !== undefined ? JSON.stringify(body) : undefined) });
  } catch {
    throw new ApiError(0, "Cannot reach the panel API. Is the backend running?");
  }
  if (res.status === 401 && path !== "/auth/login") { useAuth.getState().logout(); }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, detail(data));
  return data as T;
}

export const api = {
  get: <T>(p: string) => req<T>("GET", p),
  post: <T>(p: string, b?: unknown) => req<T>("POST", p, b ?? {}),
  put: <T>(p: string, b?: unknown) => req<T>("PUT", p, b),
  patch: <T>(p: string, b?: unknown) => req<T>("PATCH", p, b),
  del: <T = void>(p: string) => req<T>("DELETE", p),
  upload: <T>(p: string, f: FormData) => req<T>("POST", p, undefined, f),
};
