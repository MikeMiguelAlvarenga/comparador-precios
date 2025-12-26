"use client";

import { useEffect, useState } from "react";

type StoreRequestItem = {
  id: number;
  name: string;
  url: string;
  country: string;
  emailSnapshot: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
};

export default function AdminPage() {
  const [requests, setRequests] = useState<StoreRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch("/api/requests", { cache: "no-store" });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`GET /api/requests -> ${res.status}: ${txt}`);
      }

      const data: StoreRequestItem[] = await res.json();
      setRequests(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  }

  async function approve(id: number) {
    const res = await fetch(`/api/requests/${id}/approve`, { method: "POST" });
    if (!res.ok) alert(await res.text());
    load();
  }

  async function reject(id: number) {
    const res = await fetch(`/api/requests/${id}/reject`, { method: "POST" });
    if (!res.ok) alert(await res.text());
    load();
  }

  useEffect(() => {
    load();
  }, []);

  if (loading) return <div className="p-6 text-white">Cargando solicitudes...</div>;

  if (error) {
    return (
      <div className="p-6 text-white">
        <p className="text-red-400 font-semibold">Error cargando solicitudes</p>
        <pre className="mt-3 whitespace-pre-wrap text-sm text-white/70">{error}</pre>
        <button
          onClick={load}
          className="mt-4 rounded-full bg-orange-500 px-4 py-2 font-semibold text-black"
        >
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white p-6">
      <h1 className="text-2xl font-bold">Solicitudes pendientes</h1>

      {requests.length === 0 ? (
        <p className="mt-4 text-white/70">No hay solicitudes.</p>
      ) : (
        <div className="mt-4 space-y-4">
          {requests.map((r) => (
            <div key={r.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
              <div className="text-sm text-white/70">{r.emailSnapshot || "(sin email)"}</div>
              <div className="font-semibold">{r.name}</div>
              <div className="text-sm text-white/70">{r.country}</div>

              <a
                className="text-sm text-orange-400 underline"
                href={r.url}
                target="_blank"
                rel="noreferrer"
              >
                {r.url}
              </a>

              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => approve(Number(r.id))}
                  className="rounded-full bg-green-500 px-4 py-2 text-black font-semibold"
                >
                  Aprobar
                </button>
                <button
                  onClick={() => reject(Number(r.id))}
                  className="rounded-full bg-red-500 px-4 py-2 text-black font-semibold"
                >
                  Rechazar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
