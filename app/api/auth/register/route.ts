import { NextResponse } from "next/server";
import { rateLimit, clientIp, tooMany } from "@/lib/ratelimit";
import { hash } from "bcryptjs";
import { supabase } from "@/lib/supabase";
import { createToken } from "@/lib/tokens";
import { sendMail, actionEmail, appUrl } from "@/lib/mailer";

export async function POST(req: Request) {
  const rl = await rateLimit(`register:${clientIp(req.headers)}`, 5, 3600);
  if (!rl.ok) return tooMany(rl.retryAfter);
  try {
    const body = await req.json();
    const { password, name, company } = body;
    const email = String(body.email ?? "").trim().toLowerCase();

    if (!email || !password) {
      return NextResponse.json({ error: "Email e senha são obrigatórios" }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "Senha deve ter no mínimo 8 caracteres" }, { status: 400 });
    }

    const { data: existing } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", email)
      .single();

    if (existing) {
      return NextResponse.json({ error: "Este email já está cadastrado" }, { status: 409 });
    }

    const password_hash = await hash(password, 10);

    const { data: user, error } = await supabase
      .from("profiles")
      .insert({
        email,
        password_hash,
        name:     name    || "",
        company:  company || "",
        provider: "credentials",
        plan_name: "Free",
        subscription_status: "active",
        email_verified: false,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    const token = await createToken(email, "verify", 60 * 24);
    const link = `${appUrl()}/api/auth/verify?token=${token}`;
    await sendMail(email, "Confirme seu e-mail / Confirm your email", actionEmail("Bem-vindo ao BuildrAI", "Confirme seu e-mail para liberar o assistente de IA e todos os recursos.", "Confirmar e-mail", link), link);

    return NextResponse.json({ success: true, id: user.id });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Erro ao criar conta" }, { status: 500 });
  }
}
