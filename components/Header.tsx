"use client";

import Image from "next/image";
import Link from "next/link";
import { signIn, signOut, useSession } from "next-auth/react";

type HeaderProps = {
  categories: string[];
  selectedCategory: string | null;
  onSelectCategory: (category: string | null) => void;
};

type AppUser = {
  role?: "ADMIN" | "USER";
};

export default function Header({
  categories,
  selectedCategory,
  onSelectCategory,
}: HeaderProps) {
  const { data: session, status } = useSession();

  const role = (session?.user as AppUser | undefined)?.role;

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-black/70 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-4">
        <div className="flex items-center">
          <Image
            src="/Logotipoprincipal2.png"
            alt="Compara"
            width={240}
            height={80}
            priority
            className="h-auto w-[220px] object-contain"
          />
        </div>

        <div className="ml-4 flex flex-1 items-center gap-3">
          <input
            className="h-11 w-full rounded-full border border-white/10 bg-white/5 px-4 text-sm outline-none placeholder:text-white/40 focus:border-white/20"
            placeholder="¿Qué estás buscando?"
          />
          <button className="h-11 rounded-full bg-orange-500 px-6 text-sm font-semibold text-black hover:bg-orange-400">
            Buscar
          </button>
        </div>

        {status !== "authenticated" ? (
          <button
            onClick={() => signIn()}
            className="h-11 rounded-full border border-white/15 bg-white/5 px-5 text-sm font-semibold hover:border-white/25"
          >
            Iniciar sesión
          </button>
        ) : (
          <div className="flex items-center gap-2">
            {role === "ADMIN" ? (
              <Link
                href="/admin"
                className="h-11 inline-flex items-center rounded-full border border-white/15 bg-white/5 px-5 text-sm font-semibold hover:border-white/25"
              >
                Verificar tiendas
              </Link>
            ) : (
              <Link
                href="/registrar"
                className="h-11 inline-flex items-center rounded-full border border-white/15 bg-white/5 px-5 text-sm font-semibold hover:border-white/25"
              >
                Registrar tienda
              </Link>
            )}

            <button
              onClick={() => signOut()}
              className="h-11 rounded-full border border-white/15 bg-white/5 px-5 text-sm font-semibold hover:border-white/25"
            >
              Salir
            </button>
          </div>
        )}
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-4">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onSelectCategory(null)}
            className={[
              "rounded-full border px-4 py-2 text-sm font-medium transition",
              selectedCategory === null
                ? "border-orange-500/60 bg-orange-500/15 text-orange-200"
                : "border-white/15 bg-white/5 hover:border-white/25",
            ].join(" ")}
          >
            Todas
          </button>

          {categories.map((c) => {
            const active = selectedCategory === c;
            return (
              <button
                key={c}
                onClick={() => onSelectCategory(c)}
                className={[
                  "rounded-full border px-4 py-2 text-sm font-medium transition",
                  active
                    ? "border-orange-500/60 bg-orange-500/15 text-orange-200"
                    : "border-white/15 bg-white/5 hover:border-white/25",
                ].join(" ")}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
