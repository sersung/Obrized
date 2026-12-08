import { NextRequest, NextResponse } from "next/server";
import { crudHandlers } from "@/lib/crud";
import { getServerSession, authOptions } from "@/lib/auth";
import { getEntitlements } from "@/lib/plans";
import { supabase } from "@/lib/supabase";

const h = crudHandlers("projects", ["client_id","client_name","name","address","status","budget","start_date","end_date","progress","notes"]);
export const GET = () => h.list();
export const POST = async (req: NextRequest) => {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email as string | undefined;
  if (email) {
    const ent = await getEntitlements(email);
    const { data } = await supabase.from("projects").select("id").eq("user_email", email);
    if ((data?.length ?? 0) >= ent.projects)
      return NextResponse.json({ error: `Your ${ent.plan} plan allows up to ${ent.projects} projects. Upgrade to add more.`, code: "limit_reached" }, { status: 402 });
  }
  return h.create(req);
};
