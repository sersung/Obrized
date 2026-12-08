import { NextResponse } from "next/server";
import { getServerSession, authOptions } from "@/lib/auth";
import { getEntitlements } from "@/lib/plans";
import { supabase } from "@/lib/supabase";
import { smtpConfigured } from "@/lib/mailer";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const e = await getEntitlements(session.user.email);
  const { data: prof } = await supabase.from("profiles").select("email_verified").eq("email", session.user.email).single();
  return NextResponse.json({ plan: e.plan, ai: e.ai, aiMonthly: e.aiMonthly, aiUsed: e.aiUsed, projects: e.projects === Infinity ? null : e.projects, emailVerified: !!prof?.email_verified, verifyRequired: smtpConfigured() });
}
