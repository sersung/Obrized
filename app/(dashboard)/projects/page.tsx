"use client";

import { useEffect, useState } from "react";
import { FolderKanban, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Project = {
  id: string; name: string; client_name: string; address: string;
  status: "planning" | "active" | "on_hold" | "completed";
  budget: number; progress: number; start_date: string | null; end_date: string | null;
};

const STATUS: Record<Project["status"], string> = {
  planning: "bg-blue-50 text-blue-700",
  active: "bg-emerald-50 text-emerald-700",
  on_hold: "bg-amber-50 text-amber-700",
  completed: "bg-gray-100 text-gray-600",
};
const money = (n: number) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(n || 0);
const empty = { name: "", client_name: "", address: "", budget: "", status: "planning", start_date: "", end_date: "" };

export default function ProjectsPage() {
  const [items, setItems] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);

  const load = () =>
    fetch("/api/projects").then((r) => r.json())
      .then((d) => setItems(Array.isArray(d) ? d : []))
      .catch(() => toast.error("Failed to load projects"))
      .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/projects", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, budget: Number(form.budget) || 0, start_date: form.start_date || null, end_date: form.end_date || null }),
    });
    if (!res.ok) return toast.error("Failed to create project");
    toast.success("Project created"); setForm(empty); setOpen(false); load();
  }
  async function patch(id: string, body: Partial<Project>) {
    const res = await fetch(`/api/projects/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (res.ok) setItems((p) => p.map((x) => (x.id === id ? { ...x, ...body } : x)));
    else toast.error("Update failed");
  }
  async function remove(id: string) {
    if (!confirm("Delete this project?")) return;
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (res.ok) setItems((p) => p.filter((x) => x.id !== id)); else toast.error("Delete failed");
  }

  const input = "w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500";

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
          <p className="text-sm text-gray-500 mt-0.5">Track budget and progress per project</p>
        </div>
        <button onClick={() => setOpen((v) => !v)} className="flex items-center gap-2 bg-brand-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-700 shadow-sm">
          <Plus className="w-4 h-4" /> New Project
        </button>
      </div>

      {open && (
        <form onSubmit={save} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm grid sm:grid-cols-2 gap-3">
          <input required placeholder="Project name" className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input placeholder="Client" className={input} value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} />
          <input placeholder="Address" className={input} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <input type="number" min="0" placeholder="Budget (CAD)" className={input} value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
          <input type="date" className={input} value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
          <input type="date" className={input} value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
          <button className="sm:col-span-2 bg-brand-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-700">Save project</button>
        </form>
      )}

      {loading ? <p className="text-sm text-gray-500">Loading…</p> : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-10 text-center text-gray-500">
          <FolderKanban className="w-8 h-8 mx-auto mb-2 text-gray-300" /> No projects yet.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">{p.name}</h3>
                  <p className="text-xs text-gray-500 truncate">{[p.client_name, p.address].filter(Boolean).join(" · ") || "—"}</p>
                </div>
                <button onClick={() => remove(p.id)} aria-label="Delete project" className="text-gray-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
              </div>
              <div className="flex items-center justify-between mt-3 text-sm">
                <select value={p.status} onChange={(e) => patch(p.id, { status: e.target.value as Project["status"] })} className={cn("rounded-lg px-2 py-1 text-xs font-medium border-0", STATUS[p.status])}>
                  <option value="planning">Planning</option><option value="active">Active</option>
                  <option value="on_hold">On hold</option><option value="completed">Completed</option>
                </select>
                <span className="font-semibold text-gray-900">{money(p.budget)}</span>
              </div>
              <div className="mt-3">
                <div className="flex justify-between text-xs text-gray-500 mb-1"><span>Progress</span><span>{p.progress}%</span></div>
                <input type="range" min={0} max={100} step={5} value={p.progress} onChange={(e) => setItems((l) => l.map((x) => x.id === p.id ? { ...x, progress: +e.target.value } : x))} onMouseUp={(e) => patch(p.id, { progress: +(e.target as HTMLInputElement).value })} onTouchEnd={(e) => patch(p.id, { progress: +(e.target as HTMLInputElement).value })} className="w-full accent-brand-600" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
