
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          setMessage(error.message);
        } else {
          router.push("/grammar");
          router.refresh();
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) {
          setMessage(error.message);
        } else if (data.session) {
          router.push("/grammar");
          router.refresh();
        } else {
          setMessage(
            "Registrasi berhasil. Silakan periksa email untuk verifikasi akun."
          );
        }
      }
    } catch {
      setMessage("Terjadi kesalahan. Silakan coba kembali.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#faf8f4] px-5 py-10">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl">
        <Link href="/" className="text-sm font-semibold text-[#972638]">
          ← Kembali ke NIHORA
        </Link>

        <div className="mt-8 text-center">
          <h1 className="text-3xl font-extrabold text-[#972638]">
            NIHORA
          </h1>
          <p className="mt-2 text-gray-500">
            Belajar Bahasa Jepang dengan lebih terarah
          </p>
        </div>

        <div className="mt-8 grid grid-cols-2 rounded-xl bg-gray-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setMessage("");
            }}
            className={`rounded-lg py-3 font-semibold ${
              mode === "login"
                ? "bg-white text-[#972638] shadow"
                : "text-gray-500"
            }`}
          >
            Login
          </button>

          <button
            type="button"
            onClick={() => {
              setMode("register");
              setMessage("");
            }}
            className={`rounded-lg py-3 font-semibold ${
              mode === "register"
                ? "bg-white text-[#972638] shadow"
                : "text-gray-500"
            }`}
          >
            Daftar
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-gray-800 outline-none focus:border-[#972638]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-gray-800 outline-none focus:border-[#972638]"
            />
          </div>

          {message && (
            <p className="rounded-xl bg-gray-100 p-3 text-sm text-gray-700">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#972638] px-5 py-4 font-bold text-white transition hover:bg-[#7c1e2e] disabled:opacity-50"
          >
            {loading
              ? "Memproses..."
              : mode === "login"
                ? "Login"
                : "Buat Akun"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-gray-400">
          NIHORA Japanese Learning Platform
        </p>
      </div>
    </main>
  );
}
