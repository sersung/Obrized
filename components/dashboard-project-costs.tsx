"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type P = { id: string; name: string; budget: number; status: string; progress: number };
type R = { project_name: string; amount: number };
type M = { project_name: string; total: number };
const money = (n: number) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n || 0);
const key = (s: string) => (s || "").trim().toLowerCase();

/** Orçado x gasto (recibos) x materiais planejados, por projeto. Vincula por nome do projeto. */
export default function ProjectCosts() {
  const [data, setData] = useState<{ p: P[]; r: R[]; m: M[] } | null>(null);

  useEffect(() => {
    Promise.all(["projects", "receipts", "materials"].map((x) => fetch(`/api/${x}`).then((r) => r.json()).then((d) => (Array.isArray(d) ? d : []))))
      .then(([p, r, m]) => setData({ p, r, m })).catch(() => setData({ p: [], r: [], m: [] }));
  }, []);
  if (!data || data.p.length === 0) return null;

  const rows = data.p.filter((p) => p.status !== "completed").map((p) => {
    const spent = data.r.filter((r) => key(r.project_name) === key(p.name)).reduce((s, r) => s + (r.amount || 0), 0);
    const planned = data.m.filter((m) => key(m.project_name) === key(p.name)).reduce((s, m) => s + (m.total || 0), 0);
    return { ...p, spent, planned, pct: p.budget > 0 ? (spent / p.budget) * 100 : 0 };
  });
  if (rows.length === 0) return null;
  const unassigned = data.r.filter((r) => !data.p.some((p) => key(p.name) === key(r.project_name))).reduce((s, r) => s + (r.amount || 0), 0);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-gray-900">Project costs</h3>
        <Link href="/projects" className="text-xs text-brand-600 font-semibold hover:underline">All projects</Link>
      </div>
      <div className="space-y-4">
        {rows.map((p) => (
          <div key={p.id}>
            <div className="flex justify-between text-sm gap-2">
              <span className="font-medium text-gray-900 truncate">{p.name}</span>
              <span className={cn("shrink-0", p.pct > 100 ? "text-rose-600 font-semibold" : "text-gray-600")}>{money(p.spent)} / {p.budget ? money(p.budget) : "no budget"}</span>
            </div>
            <div className="h-2 rounded-full bg-gray-100 mt-1.5 overflow-hidden">
              <div className={cn("h-full rounded-full", p.pct > 100 ? "bg-rose-500" : p.pct > 80 ? "bg-amber-500" : "bg-emerald-500")} style={{ width: `${Math.min(p.pct, 100)}%` }} />
            </div>
            <p className="text-[11px] text-gray-400 mt-1">
              {p.budget > 0 ? `${Math.round(p.pct)}% of budget spent` : "Set a budget to track"} · work {p.progress}% done{p.planned > 0 && ` · materials planned ${money(p.planned)}`}
              {p.budget > 0 && p.pct > p.progress + 20 && " · ⚠ spending ahead of progress"}
            </p>
          </div>
        ))}
      </div>
      {unassigned > 0 && <p className="text-xs text-gray-400 mt-4">{money(unassigned)} in receipts not linked to a project (use the exact project name).</p>}
    </div>
  );
}
