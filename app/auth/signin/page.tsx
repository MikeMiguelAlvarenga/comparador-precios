"use client";

import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";

export default function SignInPage() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");

  return (
    <div className="min-h-screen flex items-center justify-center bg-black text-white px-4">
      <div className="w-full max-w-md rounded-xl border border-white/10 bg-white/5 p-6">
        <h1 className="text-xl font-bold mb-4 text-center">Iniciar sesión</h1>

        {error && (
          <div className="mb-4 rounded-md bg-red-500/20 p-3 text-sm text-red-300">
            Error al iniciar sesión. Verificá los datos.
          </div>
        )}

        <button
          onClick={() => signIn("google", { callbackUrl: "/" })}
          className="w-full mb-4 rounded-lg bg-white text-black py-2 font-semibold hover:bg-gray-200"
          type="button"
        >
          Iniciar sesión con Google
        </button>

        <div className="my-4 text-center text-white/50">o</div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget as HTMLFormElement;

            const emailEl = form.elements.namedItem("email") as HTMLInputElement | null;
            const passEl = form.elements.namedItem("password") as HTMLInputElement | null;

            const email = (emailEl?.value ?? "").trim().toLowerCase();
            const password = passEl?.value ?? "";

            signIn("credentials", {
              email,
              password,
              callbackUrl: "/",
              redirect: true,
            });
          }}
          className="space-y-3"
        >
          <input
            name="email"
            type="email"
            placeholder="Email"
            required
            className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm"
          />

          <input
            name="password"
            type="password"
            placeholder="Contraseña"
            required
            className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm"
          />

          <button
            type="submit"
            className="w-full rounded-lg bg-orange-500 py-2 font-semibold text-black hover:bg-orange-400"
          >
            Iniciar sesión
          </button>
        </form>
      </div>
    </div>
  );
}
