import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { createToken, recentlyIssued } from "@/lib/tokens";
import { sendMail, actionEmail, appUrl } from "@/lib/mailer";

// Sempre responde 200 (não revela se o e-mail existe).
export async function POST(req: Request) {
  const { email } = await req.json().catch(() => ({}));
  const e = String(email ?? "").trim().toLowerCase();
  if (e && e.length < 255) {
    const { data: user } = await supabase.from("profiles").select("id,provider").eq("email", e).single();
    if (user && !(await recentlyIssued(e, "reset"))) {
      const token = await createToken(e, "reset", 60);
      const link = `${appUrl()}/reset-password?token=${token}`;
      await sendMail(e, "Redefinir senha / Reset password", actionEmail("Redefinir senha", "Clique para criar uma nova senha. O link vale por 1 hora.", "Redefinir senha", link), link);
    }
  }
  return NextResponse.json({ ok: true });
}
