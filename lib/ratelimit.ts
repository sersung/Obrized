import { supabase } from "@/lib/supabase";

/** Rate limit de janela fixa, persistido no banco (funciona em serverless). */
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<{ ok: boolean; retryAfter: number }> {
  const now = Date.now();
  const { data: row } = await supabase.from("rate_limits").select("*").eq("key", key).single();
  const resetAt = row ? new Date(row.reset_at).getTime() : 0;
  if (!row || resetAt <= now) {
    const reset_at = new Date(now + windowSeconds * 1000).toISOString();
    if (row) await supabase.from("rate_limits").update({ count: 1, reset_at }).eq("key", key);
    else await supabase.from("rate_limits").insert({ key, count: 1, reset_at });
    return { ok: true, retryAfter: 0 };
  }
  if (Number(row.count) >= limit) return { ok: false, retryAfter: Math.ceil((resetAt - now) / 1000) };
  await supabase.from("rate_limits").update({ count: Number(row.count) + 1 }).eq("key", key);
  return { ok: true, retryAfter: 0 };
}

export function clientIp(headers: Headers | Record<string, string | string[] | undefined>): string {
  const get = (n: string) => {
    if (headers instanceof Headers) return headers.get(n) ?? "";
    const v = headers[n]; return Array.isArray(v) ? v[0] : v ?? "";
  };
  return (get("x-forwarded-for").split(",")[0] || get("x-real-ip") || "unknown").trim();
}

export function tooMany(retryAfter: number) {
  return new Response(JSON.stringify({ error: "Muitas tentativas. Tente novamente mais tarde.", code: "rate_limited", retryAfter }), {
    status: 429, headers: { "content-type": "application/json", "retry-after": String(retryAfter) },
  });
}
