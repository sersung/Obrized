import { describe, it, expect, vi } from "vitest";
vi.mock("@/lib/auth", () => ({ getServerSession: vi.fn(async () => (globalThis as any).__sess ?? null), authOptions: {} }));
import { NextRequest } from "next/server";
import { GET, POST } from "@/app/api/projects/route";
import { PATCH, DELETE } from "@/app/api/projects/[id]/route";
import { runTool } from "@/lib/assistant-tools";
import { supabase } from "@/lib/supabase";

const as = (email: string | null) => ((globalThis as any).__sess = email ? { user: { email } } : null);
const req = (body: unknown) => new NextRequest("http://x/api", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } });

describe("isolamento entre contas (projects)", () => {
  it("sem login = 401", async () => {
    as(null);
    expect((await GET()).status).toBe(401);
  });
  it("usuário só vê, altera e apaga os próprios registros", async () => {
    await supabase.from("profiles").insert({ email: "a@x.com", plan_name: "Pro", subscription_status: "active", password_hash: "x" });
    await supabase.from("profiles").insert({ email: "b@x.com", plan_name: "Pro", subscription_status: "active", password_hash: "x" });
    as("a@x.com");
    const created = await (await POST(req({ name: "Obra A", budget: 100, user_email: "b@x.com", evil: 1 }))).json();
    expect(created.user_email).toBe("a@x.com");      // user_email não pode ser forçado
    expect(created.evil).toBeUndefined();            // campo fora da whitelist descartado
    as("b@x.com");
    expect(await (await GET()).json()).toEqual([]);
    const ctx = { params: Promise.resolve({ id: created.id }) };
    await PATCH(req({ name: "hack" }), ctx);
    await DELETE(req({}), ctx);
    as("a@x.com");
    const list = await (await GET()).json();
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe("Obra A");
  });
  it("Free é limitado a 3 projetos", async () => {
    await supabase.from("profiles").insert({ email: "f@x.com", plan_name: "Free", subscription_status: "active", password_hash: "x" });
    as("f@x.com");
    for (let i = 0; i < 3; i++) expect((await POST(req({ name: `P${i}` }))).status).toBe(200);
    expect((await POST(req({ name: "P4" }))).status).toBe(402);
  });
});

describe("ferramentas do assistente", () => {
  it("create_material_list calcula total e respeita o dono", async () => {
    const r = await runTool("a@x.com", "create_material_list", { title: "Deck", items: [{ name: "2x6", quantity: 10, unit: "ea", unit_price: 12 }, { name: "Parafuso", quantity: 2, unit: "box", unit_price: 5.5 }] });
    expect(r.total).toBeCloseTo(131);
    expect((await runTool("b@x.com", "list_material_lists", {})).lists).toHaveLength(0);
    expect((await runTool("a@x.com", "list_material_lists", {})).lists).toHaveLength(1);
  });
  it("entradas inválidas não quebram", async () => {
    const r = await runTool("a@x.com", "create_material_list", { title: "x", items: [{ name: "y", quantity: "abc", unit: "ea" }] });
    expect(r.total).toBe(0);
    expect((await runTool("a@x.com", "nope", {})).error).toBeTruthy();
  });
});
