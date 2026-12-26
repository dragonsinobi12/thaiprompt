"use client";

export class ClientApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public data?: Record<string, unknown>,
  ) {
    super(message);
  }
}

type Listener = (e: ClientApiError) => void;
const listeners = new Set<Listener>();
/** ให้ AppProvider ฟัง error สำคัญ (ต้องล็อกอิน / ต้องยอมรับเงื่อนไข) จากทุกการเรียก API */
export function onApiError(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export async function apiFetch<T>(path: string, init: { method?: string; body?: unknown; raw?: BodyInit; signal?: AbortSignal; quiet?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  let body: BodyInit | undefined;
  if (init.raw !== undefined) {
    body = init.raw;
    headers["Content-Type"] = "application/octet-stream";
  } else if (init.body !== undefined) {
    body = JSON.stringify(init.body);
    headers["Content-Type"] = "application/json";
  }
  let res: Response;
  try {
    res = await fetch(path, { method: init.method ?? (body ? "POST" : "GET"), headers, body, signal: init.signal, credentials: "same-origin" });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ClientApiError(0, "network", "เชื่อมต่อไม่ได้ ลองดูอินเทอร์เน็ตแล้วกดใหม่อีกครั้ง");
  }
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const d = (data ?? {}) as { error?: string; message?: string };
    const err = new ClientApiError(res.status, d.error ?? "error", d.message ?? "มีบางอย่างผิดพลาด ลองใหม่อีกครั้งได้เลย", data as Record<string, unknown>);
    if (!init.quiet) listeners.forEach((l) => l(err));
    throw err;
  }
  return data as T;
}

export function qs(params: Record<string, string | number | boolean | null | undefined>) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "" && v !== false) u.set(k, String(v));
  const s = u.toString();
  return s ? `?${s}` : "";
}
