// Calls to Paystack's API with Chalk's secret key (a Supabase secret, never in the app).
// PAYSTACK_API_URL can point somewhere else for local tests. Adapted from Circle's _shared/paystack.ts.

export interface PaystackReply<T> {
  ok: boolean;
  status: number;
  message?: string;
  data?: T;
}

export async function paystack<T = Record<string, unknown>>(path: string, init: { method?: string; body?: unknown } = {}): Promise<PaystackReply<T>> {
  const secret = Deno.env.get("PAYSTACK_SECRET_KEY");
  if (!secret) return { ok: false, status: 500, message: "PAYSTACK_SECRET_KEY is not set" };
  const base = (Deno.env.get("PAYSTACK_API_URL") ?? "https://api.paystack.co").replace(/\/+$/, "");
  try {
    const response = await fetch(`${base}${path}`, {
      method: init.method ?? (init.body ? "POST" : "GET"),
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: init.body ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
    const result = await response.json().catch(() => null);
    return { ok: response.ok && result?.status === true, status: response.status, message: result?.message, data: result?.data };
  } catch (error) {
    return { ok: false, status: 0, message: String(error) };
  }
}
