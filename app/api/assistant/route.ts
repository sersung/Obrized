import { NextRequest, NextResponse } from "next/server";
import { genAI, MODEL } from "@/lib/gemini";
import { requireAi, recordAiUse } from "@/lib/plans";
import { rateLimit, tooMany } from "@/lib/ratelimit";
import { getServerSession, authOptions } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { toolDeclarations, toolLabels, runTool } from "@/lib/assistant-tools";

/* eslint-disable @typescript-eslint/no-explicit-any */
export const maxDuration = 60;

function systemPrompt(profile: any) {
  const known = profile?.onboarded
    ? `What you know about the user's business:\n- Trade: ${profile.trade}\n- Province: ${profile.province}\n- Services: ${profile.services}\n- Typical projects: ${profile.typical_projects}\n- Preferences: ${profile.preferences}`
    : `The user is NEW. Start by running a short onboarding interview (max 1-2 questions per message) to learn: their trade/services, province, typical project size, how they price (markup, units), and preferred suppliers. As soon as you learn something, call save_business_profile. Set onboarded=true when you know trade, province and typical projects. Then offer concrete next steps.`;
  return `You are the built-in AI assistant of BuildrAI, a construction management app for Canadian contractors. You help the user figure out what they need: material takeoffs (levantamento de materiais), project setup, expense logging, and looking up information (codes, products, prices).
Today is ${new Date().toISOString().slice(0, 10)}. Reply in the user's language (Portuguese, English, French or Spanish).
${known}
Rules:
- Use tools to act: create projects, material lists and receipts when the user asks or clearly needs them; confirm what you created.
- For current facts (codes, prices, products) call web_research; never invent sources. Quantities and prices you produce are ESTIMATES — say so and recommend verifying with the supplier or local code (OBC/NBC/CEC) before ordering or bidding.
- When asked for a material list, ask only for what is missing (dimensions/scope); include waste allowance (typically 5-10%) in the quantities and mention it.
- You are not a licensed engineer or lawyer; flag safety/permit/legal items for professional review.
- Be concise and practical.`;
}

export async function GET() {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email as string | undefined;
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data } = await supabase.from("assistant_messages").select("role,content,tool_calls,created_at").eq("user_email", email).order("created_at", { ascending: true });
  return NextResponse.json({ messages: (data ?? []).slice(-40) });
}

export async function POST(req: NextRequest) {
  const gate = await requireAi();
  if ("error" in gate) return gate.error;
  const email = gate.ent.email;
  const rl = await rateLimit(`assistant:${email}`, 20, 60);
  if (!rl.ok) return tooMany(rl.retryAfter);

  const { message } = await req.json().catch(() => ({}));
  const text = String(message ?? "").trim().slice(0, 4000);
  if (!text) return NextResponse.json({ error: "Empty message" }, { status: 400 });
  if (!process.env.GEMINI_API_KEY) return NextResponse.json({ error: "AI not configured" }, { status: 503 });

  const [{ data: profile }, { data: hist }] = await Promise.all([
    supabase.from("assistant_profiles").select("*").eq("user_email", email).single(),
    supabase.from("assistant_messages").select("role,content").eq("user_email", email).order("created_at", { ascending: true }),
  ]);

  const contents: any[] = (hist ?? []).slice(-20).map((m: any) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
  contents.push({ role: "user", parts: [{ text }] });
  await supabase.from("assistant_messages").insert({ user_email: email, role: "user", content: text });

  const model = genAI.getGenerativeModel({ model: MODEL, systemInstruction: systemPrompt(profile), tools: [{ functionDeclarations: toolDeclarations as any }] });
  const actions: { tool: string; label: string; ok: boolean }[] = [];
  let reply = "";

  try {
    for (let step = 0; step < 6; step++) {
      const res = await model.generateContent({ contents, generationConfig: { maxOutputTokens: 2048 } });
      const parts = res.response.candidates?.[0]?.content?.parts ?? [];
      const calls = parts.filter((p: any) => p.functionCall);
      if (!calls.length) { reply = res.response.text(); break; }
      contents.push({ role: "model", parts });
      const responses: any[] = [];
      for (const p of calls as any[]) {
        const out = await runTool(email, p.functionCall.name, p.functionCall.args ?? {});
        actions.push({ tool: p.functionCall.name, label: toolLabels[p.functionCall.name] ?? p.functionCall.name, ok: !out?.error });
        responses.push({ functionResponse: { name: p.functionCall.name, response: out } });
      }
      contents.push({ role: "user", parts: responses });
    }
    if (!reply) reply = "Done.";
  } catch (e: any) {
    console.error("assistant error", e);
    return NextResponse.json({ error: "The assistant is temporarily unavailable. Try again." }, { status: 502 });
  }

  await recordAiUse(email); // só cobra da cota quando houve resposta
  const mutating = actions.filter((a) => !a.tool.startsWith("list_"));
  await supabase.from("assistant_messages").insert({ user_email: email, role: "assistant", content: reply, tool_calls: mutating });
  return NextResponse.json({ reply, actions: mutating });
}
