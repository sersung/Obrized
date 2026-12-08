import crypto from "crypto";
import { supabase } from "@/lib/supabase";

const hash = (t: string) => crypto.createHash("sha256").update(t).digest("hex");

export async function createToken(email: string, type: "reset" | "verify", ttlMinutes: number) {
  const raw = crypto.randomBytes(32).toString("hex");
  await supabase.from("auth_tokens").insert({ email, type, token_hash: hash(raw), expires_at: new Date(Date.now() + ttlMinutes * 60000).toISOString(), used: false });
  return raw;
}

/** Valida e consome (uso único). Retorna o e-mail ou null. */
export async function consumeToken(raw: string, type: "reset" | "verify"): Promise<string | null> {
  if (!raw || raw.length < 32) return null;
  const { data } = await supabase.from("auth_tokens").select("*").eq("token_hash", hash(raw)).eq("type", type).single();
  if (!data || data.used || new Date(data.expires_at).getTime() < Date.now()) return null;
  await supabase.from("auth_tokens").update({ used: true }).eq("id", data.id);
  return data.email as string;
}

/** Evita spam: true se já existe token emitido nos últimos `seconds`. */
export async function recentlyIssued(email: string, type: "reset" | "verify", seconds = 60) {
  const { data } = await supabase.from("auth_tokens").select("*").eq("email", email).eq("type", type).order("created_at", { ascending: false });
  const last = data?.[0];
  if (!last) return false;
  const t = new Date(String(last.created_at).includes("T") ? last.created_at : String(last.created_at).replace(" ", "T") + "Z").getTime();
  return Date.now() - t < seconds * 1000;
}
