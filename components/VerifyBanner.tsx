"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

export default function VerifyBanner() {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/plan").then((r) => (r.ok ? r.json() : null)).then((p) => {
      if (p && p.verifyRequired && !p.emailVerified) setShow(true);
    }).catch(() => {});
  }, []);
  if (!show) return null;

  async function resend() {
    setBusy(true);
    const res = await fetch("/api/auth/resend-verification", { method: "POST" });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) toast.success("E-mail de confirmação enviado."); else toast.error(d.error || "Falha ao enviar");
  }
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      <span>Confirme seu e-mail para liberar o assistente de IA.</span>
      <button onClick={resend} disabled={busy} className="font-semibold underline disabled:opacity-50">Reenviar e-mail</button>
    </div>
  );
}
