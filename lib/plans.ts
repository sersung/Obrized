import { NextResponse } from "next/server";
import { getServerSession, authOptions } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { smtpConfigured } from "@/lib/mailer";

export type PlanName = "Free" | "Starter" | "Pro";

/** Fonte única de verdade dos limites por plano. IA = somente planos pagos. */
export const PLAN_LIMITS: Record<PlanName, { ai: boolean; aiMonthly: number; projects: number }> = {
  Free:    { ai: false, aiMonthly: 0,    projects: 3 },
  Starter: { ai: true,  aiMonthly: 150,  projects: 25 },
  Pro:     { ai: true,  aiMonthly: 1500, projects: Infinity },
};

export type Entitlements = { email: string; plan: PlanName; active: boolean; ai: boolean; aiMonthly: number; aiUsed: number; projects: number };

const month = () => new Date().toISOString().slice(0, 7);

export async function getEntitlements(email: string): Promise<Entitlements> {
  const { data: p } = await supabase.from("profiles").select("plan_name,subscription_status").eq("email", email).single();
  const raw = (p?.plan_name as string) || "Free";
  const plan: PlanName = raw === "Starter" || raw === "Pro" ? raw : "Free";
  const active = (p?.subscription_status ?? "active") === "active";
  const eff: PlanName = active ? plan : "Free";
  const lim = PLAN_LIMITS[eff];
  const { data: u } = await supabase.from("ai_usage").select("*").eq("user_email", email).eq("month", month()).single();
  return { email, plan: eff, active, ai: lim.ai, aiMonthly: lim.aiMonthly, aiUsed: Number(u?.count ?? 0), projects: lim.projects };
}

export async function recordAiUse(email: string) {
  const { data: u } = await supabase.from("ai_usage").select("*").eq("user_email", email).eq("month", month()).single();
  if (u) await supabase.from("ai_usage").update({ count: Number(u.count) + 1 }).eq("id", u.id);
  else await supabase.from("ai_usage").insert({ user_email: email, month: month(), count: 1 });
}

/** Guard para rotas de IA: exige login, plano pago e cota mensal. */
export async function requireAi(): Promise<{ ent: Entitlements } | { error: NextResponse }> {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email as string | undefined;
  if (!email) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  if (smtpConfigured()) {
    const { data: p } = await supabase.from("profiles").select("email_verified").eq("email", email).single();
    if (!p?.email_verified) return { error: NextResponse.json({ error: "Confirm your email to use AI features", code: "verify_email" }, { status: 403 }) };
  }
  const ent = await getEntitlements(email);
  if (!ent.ai) return { error: NextResponse.json({ error: "AI features require a paid plan", code: "upgrade_required" }, { status: 402 }) };
  if (ent.aiUsed >= ent.aiMonthly) return { error: NextResponse.json({ error: "Monthly AI quota reached", code: "quota_reached" }, { status: 429 }) };
  return { ent };
}

/** Envolve um handler de IA: exige plano pago e só desconta a cota quando a resposta é bem-sucedida (status < 400). */
export function withAi<R extends Request, A extends unknown[]>(handler: (req: R, ...rest: A) => Promise<Response>) {
  return async (req: R, ...rest: A): Promise<Response> => {
    const gate = await requireAi();
    if ("error" in gate) return gate.error;
    const res = await handler(req, ...rest);
    if (res.status < 400) await recordAiUse(gate.ent.email);
    return res;
  };
}
