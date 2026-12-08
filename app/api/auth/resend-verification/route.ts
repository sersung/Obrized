import { NextResponse } from "next/server";
import { getServerSession, authOptions } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { createToken, recentlyIssued } from "@/lib/tokens";
import { sendMail, actionEmail, appUrl, smtpConfigured } from "@/lib/mailer";

export async function POST() {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email as string | undefined;
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data: p } = await supabase.from("profiles").select("email_verified").eq("email", email).single();
  if (p?.email_verified) return NextResponse.json({ ok: true, already: true });
  if (await recentlyIssued(email, "verify")) return NextResponse.json({ error: "Aguarde um minuto para reenviar." }, { status: 429 });
  const token = await createToken(email, "verify", 60 * 24);
  const link = `${appUrl()}/api/auth/verify?token=${token}`;
  const sent = await sendMail(email, "Confirme seu e-mail / Confirm your email", actionEmail("Confirme seu e-mail", "Confirme seu e-mail para liberar o assistente de IA e todos os recursos.", "Confirmar e-mail", link), link);
  return NextResponse.json({ ok: true, sent, smtp: smtpConfigured() });
}
