"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bot, Send, Sparkles, Lock, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Msg = { role: "user" | "assistant"; content: string; actions?: { label: string; ok: boolean }[] };
type PlanInfo = { plan: string; ai: boolean; aiMonthly: number; aiUsed: number };

const SUGGESTIONS = [
  "Help me set up my business profile",
  "Make a material list for a 12x14 ft deck",
  "What does the Ontario code require for GFCI in a bathroom?",
  "Log a $240 receipt from Home Depot for lumber",
];

export default function AssistantPage() {
  const [plan, setPlan] = useState<PlanInfo | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/plan").then((r) => r.json()).then((p) => {
      setPlan(p);
      if (p.ai) fetch("/api/assistant").then((r) => r.json()).then((d) =>
        setMsgs((d.messages ?? []).map((m: any) => ({ role: m.role, content: m.content, actions: Array.isArray(m.tool_calls) ? m.tool_calls : [] }))));
    });
  }, []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);

  async function send(text: string) {
    if (!text.trim() || busy) return;
    setInput(""); setBusy(true);
    setMsgs((m) => [...m, { role: "user", content: text }]);
    try {
      const res = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: text }) });
      const d = await res.json();
      if (!res.ok) {
        if (d.code === "upgrade_required") setPlan((p) => p && { ...p, ai: false });
        throw new Error(d.error || "Request failed");
      }
      setMsgs((m) => [...m, { role: "assistant", content: d.reply, actions: d.actions }]);
      setPlan((p) => p && { ...p, aiUsed: p.aiUsed + 1 });
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  }

  if (plan && !plan.ai) {
    return (
      <div className="p-4 sm:p-6 max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center mx-auto mb-4"><Lock className="w-6 h-6 text-amber-500" /></div>
          <h1 className="text-xl font-bold text-gray-900">AI Assistant is a paid feature</h1>
          <p className="text-sm text-gray-500 mt-2">Your assistant learns your business, builds material takeoffs, logs expenses and researches codes and products for you. On the Free plan you can still create material lists and log receipts manually.</p>
          <div className="flex gap-3 justify-center mt-6">
            <Link href="/settings" className="bg-brand-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-700">See plans</Link>
            <Link href="/materials" className="border border-gray-200 text-gray-700 px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-50">Manual material list</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100dvh-4rem)] max-w-3xl mx-auto w-full p-4 sm:p-6 gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2"><Bot className="w-5 h-5 text-brand-600" /><h1 className="text-xl font-bold text-gray-900">Assistant</h1></div>
        {plan && <span className="text-xs text-gray-500">{plan.aiUsed}/{plan.aiMonthly} messages this month</span>}
      </div>

      <div className="flex-1 overflow-y-auto bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">
        {msgs.length === 0 && !busy && (
          <div className="text-center text-gray-500 py-8">
            <Sparkles className="w-8 h-8 mx-auto text-amber-400 mb-2" />
            <p className="text-sm mb-4">Tell me about your business and I&apos;ll handle takeoffs, expenses and research.</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {SUGGESTIONS.map((s) => <button key={s} onClick={() => send(s)} className="text-xs px-3 py-1.5 rounded-full border border-gray-200 hover:bg-gray-50">{s}</button>)}
            </div>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
            <div className={cn("max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap", m.role === "user" ? "bg-brand-600 text-white" : "bg-gray-50 text-gray-800")}>
              {m.content}
              {m.actions && m.actions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {m.actions.map((a, j) => <span key={j} className="inline-flex items-center gap-1 text-[11px] bg-emerald-50 text-emerald-700 rounded-full px-2 py-0.5"><CheckCircle2 className="w-3 h-3" />{a.label}</span>)}
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && <div className="text-xs text-gray-400 animate-pulse">Assistant is working…</div>}
        <div ref={end} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2">
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask anything about your jobs…" maxLength={4000}
          className="flex-1 px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
        <button disabled={busy || !input.trim()} className="bg-brand-600 text-white px-4 rounded-xl disabled:opacity-50" aria-label="Send"><Send className="w-4 h-4" /></button>
      </form>
      <p className="text-[11px] text-gray-400 text-center">AI estimates can be wrong. Verify quantities, prices and code requirements before ordering or bidding.</p>
    </div>
  );
}
