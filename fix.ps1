# fix.ps1 - reconstruye Prisma + API + Pages (Prisma v6 + SQLite) para Next App Router
$ErrorActionPreference = "Stop"

function Write-Utf8File([string]$Path, [string]$Content) {
  $dir = [System.IO.Path]::GetDirectoryName($Path)
  if ($dir -and -not [System.IO.Directory]::Exists($dir)) {
    [System.IO.Directory]::CreateDirectory($dir) | Out-Null
  }
  $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText($Path, $Content, $utf8NoBom)
}

function Ensure-Dir([string]$Path) {
  if (-not [System.IO.Directory]::Exists($Path)) {
    [System.IO.Directory]::CreateDirectory($Path) | Out-Null
  }
}

Write-Host "== 0) Verificando raiz del proyecto (package.json) ==" -ForegroundColor Cyan
if (-not (Test-Path ".\package.json")) { throw "No encuentro package.json. Ejecuta este script en la raiz del proyecto." }

Write-Host "== 1) Limpieza (borra lo que suele romper) ==" -ForegroundColor Cyan
$toDelete = @(
  ".\.next",
  ".\dev.db",
  ".\.env",
  ".\prisma",
  ".\lib",
  ".\app\api",
  ".\app\admin",
  ".\app\registrar",
  ".\prisma.config.ts",
  ".\fix.ps1.old"
)
foreach ($p in $toDelete) {
  if (Test-Path $p) {
    Remove-Item $p -Recurse -Force -ErrorAction SilentlyContinue
  }
}

Write-Host "== 2) Asegurar Prisma v6 (estable) ==" -ForegroundColor Cyan
# Fuerza Prisma 6 para evitar el cambio de config de Prisma 7 que te rompía todo
npm remove prisma @prisma/client | Out-Null
npm i prisma@6.19.1 @prisma/client@6.19.1 | Out-Null

Write-Host "== 3) Crear estructura de carpetas ==" -ForegroundColor Cyan
Ensure-Dir ".\prisma"
Ensure-Dir ".\lib"
Ensure-Dir ".\app\admin"
Ensure-Dir ".\app\registrar"
Ensure-Dir ".\app\api\requests\[id]\approve"
Ensure-Dir ".\app\api\requests\[id]\reject"
Ensure-Dir ".\app\api\stores\[id]"

Write-Host "== 4) Escribir .env ==" -ForegroundColor Cyan
Write-Utf8File ".\.env" @'
DATABASE_URL="file:./dev.db"
'@

Write-Host "== 5) Escribir prisma/schema.prisma (Prisma v6) ==" -ForegroundColor Cyan
Write-Utf8File ".\prisma\schema.prisma" @'
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model User {
  id        Int      @id @default(autoincrement())
  email     String   @unique
  name      String?
  role      Role     @default(USER)
  createdAt DateTime @default(now())

  stores    Store[]
  requests  StoreRequest[]
}

model Store {
  id        Int      @id @default(autoincrement())
  name      String
  url       String
  country   String
  approved  Boolean  @default(true)

  ownerId   Int
  owner     User     @relation(fields: [ownerId], references: [id])

  createdAt DateTime @default(now())
}

model StoreRequest {
  id        Int      @id @default(autoincrement())
  name      String
  url       String
  country   String

  userId    Int
  user      User     @relation(fields: [userId], references: [id])

  status    RequestStatus @default(PENDING)
  createdAt DateTime      @default(now())
}

enum Role {
  USER
  ADMIN
}

enum RequestStatus {
  PENDING
  APPROVED
  REJECTED
}
'@

Write-Host "== 6) Escribir lib/prisma.ts (singleton) ==" -ForegroundColor Cyan
Write-Utf8File ".\lib\prisma.ts" @'
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    // log: ["query", "error", "warn"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
'@

Write-Host "== 7) Escribir API: app/api/requests/route.ts ==" -ForegroundColor Cyan
Write-Utf8File ".\app\api\requests\route.ts" @'
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const body = await req.json();

  const request = await prisma.storeRequest.create({
    data: {
      name: body.name,
      url: body.url,
      country: body.country,
      userId: 1, // luego lo cambiamos por auth real
      status: "PENDING",
    },
  });

  return NextResponse.json(request);
}

export async function GET() {
  const requests = await prisma.storeRequest.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(requests);
}
'@

Write-Host "== 8) Escribir API: app/api/requests/[id]/approve/route.ts ==" -ForegroundColor Cyan
Write-Utf8File ".\app\api\requests\[id]\approve\route.ts" @'
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const request = await prisma.storeRequest.update({
    where: { id: Number(params.id) },
    data: { status: "APPROVED" },
  });

  await prisma.store.create({
    data: {
      name: request.name,
      url: request.url,
      country: request.country,
      ownerId: request.userId,
      approved: true,
    },
  });

  return NextResponse.json({ ok: true });
}
'@

Write-Host "== 9) Escribir API: app/api/requests/[id]/reject/route.ts ==" -ForegroundColor Cyan
Write-Utf8File ".\app\api\requests\[id]\reject\route.ts" @'
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(
  _req: Request,
  { params }: { params: { id: string } }
) {
  await prisma.storeRequest.update({
    where: { id: Number(params.id) },
    data: { status: "REJECTED" },
  });

  return NextResponse.json({ ok: true });
}
'@

Write-Host "== 10) Escribir API: app/api/stores/route.ts ==" -ForegroundColor Cyan
Write-Utf8File ".\app\api\stores\route.ts" @'
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const stores = await prisma.store.findMany({
    where: { approved: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(stores);
}
'@

Write-Host "== 11) Escribir API: app/api/stores/[id]/route.ts ==" -ForegroundColor Cyan
Write-Utf8File ".\app\api\stores\[id]\route.ts" @'
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const body = await req.json();

  const store = await prisma.store.update({
    where: { id: Number(params.id) },
    data: {
      name: body.name ?? undefined,
      url: body.url ?? undefined,
      country: body.country ?? undefined,
      approved: body.approved ?? undefined,
    },
  });

  return NextResponse.json(store);
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  await prisma.store.delete({ where: { id: Number(params.id) } });
  return NextResponse.json({ ok: true });
}
'@

Write-Host "== 12) Escribir Page: app/registrar/page.tsx ==" -ForegroundColor Cyan
Write-Utf8File ".\app\registrar\page.tsx" @'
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
      setMsg("Solicitud enviada ✅ (mirá /admin)");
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
          placeholder="País"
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
'@

Write-Host "== 13) Escribir Page: app/admin/page.tsx ==" -ForegroundColor Cyan
Write-Utf8File ".\app\admin\page.tsx" @'
"use client";

import { useEffect, useState } from "react";

type StoreRequestItem = {
  id: number;
  name: string;
  url: string;
  country: string;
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

  useEffect(() => { load(); }, []);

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
              <div className="font-semibold">{r.name}</div>
              <div className="text-sm text-white/70">{r.country}</div>
              <a className="text-sm text-orange-400 underline" href={r.url} target="_blank" rel="noreferrer">
                {r.url}
              </a>

              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => approve(r.id)}
                  className="rounded-full bg-green-500 px-4 py-2 text-black font-semibold"
                >
                  Aprobar
                </button>
                <button
                  onClick={() => reject(r.id)}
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
'@

Write-Host "== 14) Prisma generate + migrate ==" -ForegroundColor Cyan
npx prisma generate
npx prisma migrate dev --name init

Write-Host "== 15) Seed: crear user id=1 (admin) para que userId:1 funcione ==" -ForegroundColor Cyan
Write-Utf8File ".\prisma\seed-user1.js" @'
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const email = "admin@local.test";
  const existing = await prisma.user.findUnique({ where: { email } });
  if (!existing) {
    await prisma.user.create({
      data: { email, name: "Admin", role: "ADMIN" }
    });
  }
  const u = await prisma.user.findUnique({ where: { email } });
  console.log("Admin listo:", u);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
'@
node .\prisma\seed-user1.js

Write-Host "== LISTO ==" -ForegroundColor Green
Write-Host "Ahora corre el dev asi (Turbopack off por si acaso):" -ForegroundColor Yellow
Write-Host '  $env:NEXT_DISABLE_TURBOPACK="1"; npm run dev' -ForegroundColor Yellow
Write-Host "Proba:" -ForegroundColor Yellow
Write-Host "  http://localhost:3000/registrar" -ForegroundColor Yellow
Write-Host "  http://localhost:3000/admin" -ForegroundColor Yellow
