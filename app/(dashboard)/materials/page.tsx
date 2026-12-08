"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Package, Plus, Trash2, Sparkles, X } from "lucide-react";
import { toast } from "sonner";

type Item = { name: string; quantity: number; unit: string; unit_price: number };
type List = { id: string; title: string; project_name: string; items: Item[]; total: number; source: "manual" | "ai"; notes: string; created_at: string };
const money = (n: number) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(n || 0);
const blank: Item = { name: "", quantity: 1, unit: "ea", unit_price: 0 };

export default function MaterialsPage() {
  const [lists, setLists] = useState<List[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [project, setProject] = useState("");
  const [items, setItems] = useState<Item[]>([{ ...blank }]);

  const load = () => fetch("/api/materials").then((r) => r.json()).then((d) => setLists(Array.isArray(d) ? d : []))
    .catch(() => toast.error("Failed to load")).finally(() => setLoading(false));
  const [projNames, setProjNames] = useState<string[]>([]);
  useEffect(() => { fetch("/api/projects").then((r) => r.json()).then((d) => setProjNames(Array.isArray(d) ? d.map((x: any) => x.name) : [])).catch(() => {}); }, []);
  useEffect(() => { load(); }, []);

  const total = items.reduce((t, i) => t + (i.quantity || 0) * (i.unit_price || 0), 0);
  const setItem = (idx: number, patch: Partial<Item>) => setItems((l) => l.map((x, i) => (i === idx ? { ...x, ...patch } : x)));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const clean = items.filter((i) => i.name.trim());
    if (!clean.length) return toast.error("Add at least one item");
    const res = await fetch("/api/materials", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, project_name: project, items: clean, total }) });
    if (!res.ok) return toast.error("Failed to save");
    toast.success("Material list saved"); setEditing(false); setTitle(""); setProject(""); setItems([{ ...blank }]); load();
  }
  async function remove(id: string) {
    if (!confirm("Delete this list?")) return;
    const res = await fetch(`/api/materials/${id}`, { method: "DELETE" });
    if (res.ok) setLists((l) => l.filter((x) => x.id !== id)); else toast.error("Delete failed");
  }
  const input = "px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500";

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6 max-w-5xl mx-auto">
      <datalist id="project-names">{projNames.map((n) => <option key={n} value={n} />)}</datalist>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Materials</h1>
          <p className="text-sm text-gray-500 mt-0.5">Material takeoff lists · <Link href="/assistant" className="text-brand-600 hover:underline inline-flex items-center gap-1"><Sparkles className="w-3 h-3" />let the AI assistant build them</Link></p>
        </div>
        <button onClick={() => setEditing((v) => !v)} className="flex items-center gap-2 bg-brand-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-700 shadow-sm"><Plus className="w-4 h-4" /> New List</button>
      </div>

      {editing && (
        <form onSubmit={save} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <input required placeholder="List title (e.g. Deck framing)" className={input} value={title} onChange={(e) => setTitle(e.target.value)} />
            <input list="project-names" placeholder="Project" className={input} value={project} onChange={(e) => setProject(e.target.value)} />
          </div>
          <div className="space-y-2">
            {items.map((it, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-center">
                <input placeholder="Material" className={`${input} col-span-12 sm:col-span-5`} value={it.name} onChange={(e) => setItem(i, { name: e.target.value })} />
                <input type="number" min="0" step="any" className={`${input} col-span-3 sm:col-span-2`} value={it.quantity} onChange={(e) => setItem(i, { quantity: +e.target.value })} />
                <input placeholder="unit" className={`${input} col-span-3 sm:col-span-2`} value={it.unit} onChange={(e) => setItem(i, { unit: e.target.value })} />
                <input type="number" min="0" step="0.01" placeholder="$ each" className={`${input} col-span-4 sm:col-span-2`} value={it.unit_price} onChange={(e) => setItem(i, { unit_price: +e.target.value })} />
                <button type="button" aria-label="Remove item" onClick={() => setItems((l) => l.length > 1 ? l.filter((_, k) => k !== i) : l)} className="col-span-2 sm:col-span-1 text-gray-300 hover:text-red-500 justify-self-center"><X className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => setItems((l) => [...l, { ...blank }])} className="text-sm text-brand-600 font-medium">+ Add item</button>
            <span className="text-sm font-semibold text-gray-900">Total {money(total)}</span>
          </div>
          <button className="w-full bg-brand-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-700">Save list</button>
        </form>
      )}

      {loading ? <p className="text-sm text-gray-500">Loading…</p> : lists.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-10 text-center text-gray-500"><Package className="w-8 h-8 mx-auto mb-2 text-gray-300" />No material lists yet.</div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {lists.map((l) => (
            <div key={l.id} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">{l.title || "Untitled"}</h3>
                  <p className="text-xs text-gray-500 truncate">{l.project_name || "No project"}{l.source === "ai" && <span className="ml-2 inline-flex items-center gap-0.5 text-amber-600"><Sparkles className="w-3 h-3" />AI</span>}</p>
                </div>
                <button onClick={() => remove(l.id)} aria-label="Delete list" className="text-gray-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
              </div>
              <ul className="mt-3 text-sm text-gray-600 space-y-0.5 max-h-40 overflow-y-auto">
                {(l.items ?? []).map((i, k) => <li key={k} className="flex justify-between gap-2"><span className="truncate">{i.name}</span><span className="text-gray-400 shrink-0">{i.quantity} {i.unit}</span></li>)}
              </ul>
              <p className="mt-3 text-right font-semibold text-gray-900">{money(l.total)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
