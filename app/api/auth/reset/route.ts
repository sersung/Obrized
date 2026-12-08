import { NextResponse } from "next/server";
import { rateLimit, clientIp, tooMany } from "@/lib/ratelimit";
import { hash } from "bcryptjs";
import { supabase } from "@/lib/supabase";
import { consumeToken } from "@/lib/tokens";

export async function POST(req: Request) {
  const rl = await rateLimit(`reset:${clientIp(req.headers)}`, 10, 3600);
  if (!rl.ok) return tooMany(rl.retryAfter);
  const { token, password } = await req.json().catch(() => ({}));
  if (typeof password !== "string" || password.length < 8)
    return NextResponse.json({ error: "A senha deve ter no mínimo 8 caracteres" }, { status: 400 });
  const email = await consumeToken(String(token ?? ""), "reset");
  if (!email) return NextResponse.json({ error: "Link inválido ou expirado" }, { status: 400 });
  const password_hash = await hash(password, 10);
  // posse do e-mail comprovada pelo link => também verifica o e-mail
  await supabase.from("profiles").update({ password_hash, email_verified: true }).eq("email", email);
  return NextResponse.json({ ok: true });
}
