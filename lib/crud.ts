import { NextRequest, NextResponse } from "next/server";
import { getServerSession, authOptions } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

/** Gera handlers REST multi-tenant (filtrados por user_email) para uma tabela. */
export function crudHandlers(table: string, allowed: string[]) {
  const pick = (body: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(body).filter(([k]) => allowed.includes(k)));

  async function email() {
    const session = await getServerSession(authOptions);
    return session?.user?.email as string | undefined;
  }
  const unauth = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  return {
    async list() {
      const user = await email();
      if (!user) return unauth();
      const { data, error } = await supabase.from(table).select("*").eq("user_email", user).order("created_at", { ascending: false });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json(data ?? []);
    },
    async create(req: NextRequest) {
      const user = await email();
      if (!user) return unauth();
      const body = pick(await req.json());
      const { data, error } = await supabase.from(table).insert({ ...body, user_email: user }).select().single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json(data);
    },
    async update(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
      const user = await email();
      if (!user) return unauth();
      const { id } = await ctx.params;
      const body = { ...pick(await req.json()), updated_at: new Date().toISOString() };
      if (table === "receipts") delete (body as any).updated_at;
      const { data, error } = await supabase.from(table).update(body).eq("id", id).eq("user_email", user).select().single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json(data);
    },
    async remove(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
      const user = await email();
      if (!user) return unauth();
      const { id } = await ctx.params;
      const { error } = await supabase.from(table).delete().eq("id", id).eq("user_email", user);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true });
    },
  };
}
