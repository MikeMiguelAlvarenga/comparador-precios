"use client";

import { useState } from "react";

export default function RegistrarPage() {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [country, setCountry] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, url, country }),
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`POST /api/requests -> ${res.status}: ${txt}`);
      }

      setName(""); setUrl(""); setCountry("");
      setMsg("Solicitud enviada âœ… (mirÃ¡ /admin)");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-black text-white p-6">
      <h1 className="text-2xl font-bold">Registrar tienda</h1>

      <form onSubmit={submit} className="mt-6 space-y-3 max-w-md">
        <input
          className="w-full rounded-lg bg-white/5 border border-white/10 p-3"
          placeholder="Nombre de la tienda"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          className="w-full rounded-lg bg-white/5 border border-white/10 p-3"
          placeholder="URL de la tienda"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
        />
        <input
          className="w-full rounded-lg bg-white/5 border border-white/10 p-3"
          placeholder="Pais"
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          required
        />

        <button
          disabled={loading}
          className="rounded-full bg-orange-500 px-4 py-2 font-semibold text-black disabled:opacity-60"
        >
          {loading ? "Enviando..." : "Enviar solicitud"}
        </button>
      </form>

      {msg && <pre className="mt-4 whitespace-pre-wrap text-sm text-white/80">{msg}</pre>}
    </div>
  );
}