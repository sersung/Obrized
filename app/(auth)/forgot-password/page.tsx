"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setLoading(true);
    await fetch("/api/auth/forgot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) }).catch(() => {});
    setLoading(false); setSent(true);
  }
  return (
    <div className="w-full max-w-md bg-white rounded-2xl border border-gray-150 shadow-sm p-8 space-y-4">
      <h1 className="text-xl font-bold text-gray-900">Recuperar senha</h1>
      {sent ? (
        <p className="text-sm text-gray-600">Se existir uma conta com esse e-mail, enviamos um link para redefinir a senha (válido por 1 hora). Verifique também o spam.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-gray-500">Informe seu e-mail e enviaremos um link para criar uma nova senha.</p>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com"
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
          <button disabled={loading} className="w-full bg-brand-600 text-white py-3 rounded-xl font-bold hover:bg-brand-700 disabled:opacity-60">{loading ? "Enviando..." : "Enviar link"}</button>
        </form>
      )}
      <p className="text-center text-xs text-gray-500"><Link href="/login" className="text-brand-600 font-semibold hover:underline">Voltar ao login</Link></p>
    </div>
  );
}
