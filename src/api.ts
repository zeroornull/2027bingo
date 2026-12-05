export async function api<T = unknown>(url: string, { method = "GET", body }: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(url, {
    method,
    credentials: "same-origin",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json().catch(() => ({ code: -1, message: "Request failed" }))) as {
    code?: number;
    message?: string;
    data?: T;
  };
  if (data.code !== 0) throw new Error(data.message || "Request failed");
  return data.data as T;
}
