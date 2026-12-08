"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

function Form() {
  const token = useSearchParams().get("token") ?? "";
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setLoading(true);
    const res = await fetch("/api/auth/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password: pw }) });
    const d = await res.json().catch(() => ({}));
    setLoading(false);
    if (res.ok) router.push("/login?reset=1"); else setError(d.error || "Erro ao redefinir");
  }
  return (
    <div className="w-full max-w-md bg-white rounded-2xl border border-gray-150 shadow-sm p-8 space-y-4">
      <h1 className="text-xl font-bold text-gray-900">Nova senha</h1>
      {!token ? <p className="text-sm text-red-600">Link inválido.</p> : (
        <form onSubmit={submit} className="space-y-4">
          {error && <div className="bg-red-50 border border-red-100 text-red-700 text-sm px-4 py-3 rounded-xl">{error}</div>}
          <input type="password" required minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Mínimo 8 caracteres"
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
          <button disabled={loading} className="w-full bg-brand-600 text-white py-3 rounded-xl font-bold hover:bg-brand-700 disabled:opacity-60">{loading ? "Salvando..." : "Redefinir senha"}</button>
        </form>
      )}
      <p className="text-center text-xs text-gray-500"><Link href="/login" className="text-brand-600 font-semibold hover:underline">Voltar ao login</Link></p>
    </div>
  );
}
export default function ResetPasswordPage() { return <Suspense><Form /></Suspense>; }
