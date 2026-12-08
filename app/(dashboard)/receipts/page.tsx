"use client";

import { useEffect, useMemo, useState } from "react";
import { Receipt as ReceiptIcon, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Rec = {
  id: string; vendor: string; category: string; project_name: string;
  amount: number; tax: number; receipt_date: string | null; status: "pending" | "reviewed" | "processed"; notes: string;
};
const CATEGORIES = ["Materials", "Labor", "Equipment", "Tools", "Fuel", "Other"];
const BADGE: Record<Rec["status"], string> = { pending: "bg-amber-50 text-amber-700", reviewed: "bg-blue-50 text-blue-700", processed: "bg-emerald-50 text-emerald-700" };
const money = (n: number) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(n || 0);
const empty = { vendor: "", category: "Materials", project_name: "", amount: "", tax: "", receipt_date: new Date().toISOString().slice(0, 10), notes: "" };

export default function ReceiptsPage() {
  const [items, setItems] = useState<Rec[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [cat, setCat] = useState("All");

  const load = () =>
    fetch("/api/receipts").then((r) => r.json())
      .then((d) => setItems(Array.isArray(d) ? d : []))
      .catch(() => toast.error("Failed to load receipts"))
      .finally(() => setLoading(false));
  const [projNames, setProjNames] = useState<string[]>([]);
  useEffect(() => { fetch("/api/projects").then((r) => r.json()).then((d) => setProjNames(Array.isArray(d) ? d.map((x: any) => x.name) : [])).catch(() => {}); }, []);
  useEffect(() => { load(); }, []);

  const totals = useMemo(() => {
    const by: Record<string, number> = {};
    items.forEach((r) => { by[r.category] = (by[r.category] ?? 0) + (r.amount || 0); });
    return { by, sum: items.reduce((s, r) => s + (r.amount || 0), 0) };
  }, [items]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/receipts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, amount: Number(form.amount) || 0, tax: Number(form.tax) || 0 }) });
    if (!res.ok) return toast.error("Failed to save receipt");
    toast.success("Receipt saved"); setForm(empty); setOpen(false); load();
  }
  async function setStatus(id: string, status: Rec["status"]) {
    const res = await fetch(`/api/receipts/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    if (res.ok) setItems((p) => p.map((x) => (x.id === id ? { ...x, status } : x))); else toast.error("Update failed");
  }
  async function remove(id: string) {
    if (!confirm("Delete this receipt?")) return;
    const res = await fetch(`/api/receipts/${id}`, { method: "DELETE" });
    if (res.ok) setItems((p) => p.filter((x) => x.id !== id)); else toast.error("Delete failed");
  }
  const input = "w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500";
  const shown = cat === "All" ? items : items.filter((r) => r.category === cat);

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6 max-w-7xl mx-auto">
      <datalist id="project-names">{projNames.map((n) => <option key={n} value={n} />)}</datalist>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Receipts</h1>
          <p className="text-sm text-gray-500 mt-0.5">Log and categorize job expenses · Total {money(totals.sum)}</p>
        </div>
        <button onClick={() => setOpen((v) => !v)} className="flex items-center gap-2 bg-brand-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-700 shadow-sm">
          <Plus className="w-4 h-4" /> New Receipt
        </button>
      </div>

      {open && (
        <form onSubmit={save} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm grid sm:grid-cols-2 gap-3">
          <input required placeholder="Vendor" className={input} value={form.vendor} onChange={(e) => setForm({ ...form, vendor: e.target.value })} />
          <select className={input} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <input list="project-names" placeholder="Project" className={input} value={form.project_name} onChange={(e) => setForm({ ...form, project_name: e.target.value })} />
          <input type="date" className={input} value={form.receipt_date} onChange={(e) => setForm({ ...form, receipt_date: e.target.value })} />
          <input required type="number" step="0.01" min="0" placeholder="Amount (CAD)" className={input} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <input type="number" step="0.01" min="0" placeholder="Tax" className={input} value={form.tax} onChange={(e) => setForm({ ...form, tax: e.target.value })} />
          <input placeholder="Notes" className={cn(input, "sm:col-span-2")} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <button className="sm:col-span-2 bg-brand-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-700">Save receipt</button>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        {["All", ...CATEGORIES].map((c) => (
          <button key={c} onClick={() => setCat(c)} className={cn("px-3 py-1.5 rounded-full text-xs font-medium border", cat === c ? "bg-brand-600 text-white border-brand-600" : "bg-white text-gray-600 border-gray-200")}>
            {c}{c !== "All" && totals.by[c] ? ` · ${money(totals.by[c])}` : ""}
          </button>
        ))}
      </div>

      {loading ? <p className="text-sm text-gray-500">Loading…</p> : shown.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-10 text-center text-gray-500">
          <ReceiptIcon className="w-8 h-8 mx-auto mb-2 text-gray-300" /> No receipts yet.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm divide-y divide-gray-100">
          {shown.map((r) => (
            <div key={r.id} className="flex items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-gray-900 truncate">{r.vendor}</p>
                <p className="text-xs text-gray-500 truncate">{[r.category, r.project_name, r.receipt_date].filter(Boolean).join(" · ")}</p>
              </div>
              <select value={r.status} onChange={(e) => setStatus(r.id, e.target.value as Rec["status"])} className={cn("rounded-lg px-2 py-1 text-xs font-medium border-0", BADGE[r.status])}>
                <option value="pending">Pending</option><option value="reviewed">Reviewed</option><option value="processed">Processed</option>
              </select>
              <span className="font-semibold text-gray-900 w-24 text-right">{money(r.amount)}</span>
              <button onClick={() => remove(r.id)} aria-label="Delete receipt" className="text-gray-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
