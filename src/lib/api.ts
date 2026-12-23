let csrf: string | null = null;
export const setCsrf = (v: string | null) => {
  csrf = v;
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function api<T = unknown>(path: string, init: { method?: string; json?: unknown; body?: BodyInit; headers?: Record<string, string> } = {}): Promise<T> {
  const method = init.method || "GET";
  const headers: Record<string, string> = { ...(init.headers || {}) };
  if (init.json !== undefined) headers["Content-Type"] = "application/json";
  if (method !== "GET" && csrf) headers["X-CSRF-Token"] = csrf;
  let res: Response;
  try {
    res = await fetch(path, { method, headers, credentials: "same-origin", body: init.json !== undefined ? JSON.stringify(init.json) : init.body });
  } catch {
    throw new ApiError("Сервер недоступен. Запустите backend: node server/index.js", 0);
  }
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // Not JSON — most likely a static host without the API
    throw new ApiError("Сервер API недоступен (получен не JSON). Запустите backend: node server/index.js", res.status || 0);
  }
  if (!res.ok) throw new ApiError((data as { error?: string })?.error || `Ошибка ${res.status}`, res.status);
  return data as T;
}
