import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { consumeToken } from "@/lib/tokens";

export async function GET(req: NextRequest) {
  const email = await consumeToken(req.nextUrl.searchParams.get("token") ?? "", "verify");
  if (email) await supabase.from("profiles").update({ email_verified: true }).eq("email", email);
  return NextResponse.redirect(new URL(email ? "/login?verified=1" : "/login?verified=0", req.nextUrl.origin));
}
