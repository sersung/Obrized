import { describe, it, expect, vi } from "vitest";
vi.mock("@/lib/auth", () => ({ getServerSession: vi.fn(async () => (globalThis as any).__sess ?? null), authOptions: {} }));
import { getEntitlements, recordAiUse, requireAi, PLAN_LIMITS } from "@/lib/plans";
import { supabase } from "@/lib/supabase";

const setSession = (email: string | null) => ((globalThis as any).__sess = email ? { user: { email } } : null);
const mk = (email: string, plan_name: string, subscription_status = "active") =>
  supabase.from("profiles").insert({ email, plan_name, subscription_status, password_hash: "x" });

describe("planos e entitlements", () => {
  it("Free não tem IA", async () => {
    await mk("free@x.com", "Free");
    const e = await getEntitlements("free@x.com");
    expect(e).toMatchObject({ plan: "Free", ai: false, projects: PLAN_LIMITS.Free.projects });
  });
  it("Starter e Pro têm IA com cotas diferentes", async () => {
    await mk("s@x.com", "Starter"); await mk("p@x.com", "Pro");
    expect((await getEntitlements("s@x.com")).aiMonthly).toBe(150);
    expect((await getEntitlements("p@x.com")).aiMonthly).toBe(1500);
  });
  it("assinatura não ativa volta para Free", async () => {
    await mk("c@x.com", "Pro", "canceled");
    expect((await getEntitlements("c@x.com")).plan).toBe("Free");
  });
  it("e-mail desconhecido é Free", async () => {
    expect((await getEntitlements("ghost@x.com")).ai).toBe(false);
  });
  it("requireAi: 401 sem login, 402 no Free, ok no Starter", async () => {
    setSession(null);
    expect((await requireAi() as any).error.status).toBe(401);
    setSession("free@x.com");
    expect((await requireAi() as any).error.status).toBe(402);
    setSession("s@x.com");
    expect((await requireAi() as any).ent.plan).toBe("Starter");
  });
  it("cota mensal esgotada retorna 429", async () => {
    await mk("q@x.com", "Starter");
    for (let i = 0; i < 150; i++) await recordAiUse("q@x.com");
    expect((await getEntitlements("q@x.com")).aiUsed).toBe(150);
    setSession("q@x.com");
    expect((await requireAi() as any).error.status).toBe(429);
  });
});
