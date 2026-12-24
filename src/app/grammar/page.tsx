
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Grammar = {
  id: number;
  jlpt_level: string;
  lesson_number: number;
  title: string;
  pattern: string;
  meaning: string;
  explanation: string;
  example_japanese: string;
  example_reading: string;
  example_romaji: string;
  example_meaning: string;
};

export default function GrammarPage() {
  const [level, setLevel] = useState("N5");
  const [lessons, setLessons] = useState<Grammar[]>([]);
  const [selected, setSelected] = useState<Grammar | null>(null);
  const [completed, setCompleted] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [progressError, setProgressError] = useState("");
  const [userId, setUserId] = useState<string | null>(null);


  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setError("");
      setProgressError("");
      setSelected(null);

      // 1. Ambil materi Grammar
      const { data, error: grammarError } = await supabase
        .from("grammar")
        .select("*")
        .eq("jlpt_level", level)
        .order("lesson_number", { ascending: true });

      if (!active) return;

      if (grammarError) {
        setError(grammarError.message);
        setLessons([]);
        setLoading(false);
        return;
      }

      setLessons(data || []);

      // 2. Periksa sesi login
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (!active) return;

      if (sessionError) {
        setUserId(null);
        setCompleted([]);
        setProgressError("Gagal memeriksa sesi: " + sessionError.message);
        setLoading(false);
        return;
      }

      // 3. Jika belum login
      if (!session?.user) {
        setUserId(null);
        setCompleted([]);
        setProgressError(
          "Login untuk menyimpan dan menyinkronkan progres Grammar."
        );
        setLoading(false);
        return;
      }

      const user = session.user;
      setUserId(user.id);

      // 4. Ambil progres pengguna
      const { data: progressData, error: progressFetchError } =
        await supabase
          .from("grammar_progress")
          .select("lesson_number, status")
          .eq("user_id", user.id)
          .eq("status", "completed");

      if (!active) return;

      if (progressFetchError) {
        setProgressError(
          "Gagal mengambil progres: " + progressFetchError.message
        );
        setCompleted([]);
      } else {
        setCompleted(
          (progressData || []).map((item) => item.lesson_number)
        );
      }

      setLoading(false);
    }

    loadData();

    return () => {
      active = false;
    };
  }, [level]);


    const selectedIndex = selected
    ? lessons.findIndex((item) => item.id === selected.id)
    : -1;

  const completedCount = lessons.filter((item) =>
    completed.includes(item.lesson_number)
  ).length;

  const progress = lessons.length
    ? Math.round((completedCount / lessons.length) * 100)
    : 0;

  async function markCompleted() {
    if (!selected || saving) return;

    if (!userId) {
      setProgressError(
        "Silakan login terlebih dahulu untuk menyimpan progres."
      );
      return;
    }

    setSaving(true);
    setProgressError("");

    const { error: saveError } = await supabase
      .from("grammar_progress")
      .upsert(
        {
          user_id: userId,
          lesson_number: selected.lesson_number,
          status: "selesai",
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "user_id,lesson_number",
        }
      );

    if (saveError) {
      setProgressError("Gagal menyimpan progres: " + saveError.message);
      setSaving(false);
      return;
    }

    setCompleted((previous) =>
      Array.from(new Set([...previous, selected.lesson_number]))
    );

    setSaving(false);
  }

  function selectLesson(index: number) {
    if (index >= 0 && index < lessons.length) {
      setSelected(lessons[index]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  return (
    <main className="min-h-screen bg-[#faf8f4] px-5 py-8 text-[#292522]">
      <div className="mx-auto max-w-5xl">

        <Link href="/" className="font-bold text-[#972638]">
          â† Dashboard NIHORA
        </Link>

        <div className="mb-8 mt-8">
          <p className="text-sm font-semibold tracking-widest text-[#972638]">
            NIHORA LEARNING
          </p>
          <h1 className="mt-2 text-3xl font-bold">
            Japanese Grammar
          </h1>
          <p className="mt-2 text-gray-500">
            Kuasai tata bahasa Jepang dari N5 hingga N1.
          </p>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          {["N5", "N4", "N3", "N2", "N1"].map((item) => (
            <button
              key={item}
              onClick={() => setLevel(item)}
              className={`rounded-xl px-6 py-3 font-bold transition ${
                level === item
                  ? "bg-[#972638] text-white shadow-md"
                  : "bg-white text-gray-600 hover:bg-[#f1e7e3]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="mb-6 rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm text-gray-500">Level {level}</p>
              <h2 className="mt-1 text-2xl font-bold">
                Grammar Lessons
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                {lessons.length} materi tersedia
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-[#972638]">
                {progress}%
              </p>
              <p className="text-xs text-gray-500">Progres belajar</p>
            </div>
          </div>

          <div className="mt-5 h-3 overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-[#972638] transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>

          <p className="mt-2 text-xs text-gray-500">
            {completedCount} dari {lessons.length} materi selesai
          </p>
        </div>

        {progressError && (
          <div className="mb-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
            {progressError}
          </div>
        )}

        {loading && (
          <div className="rounded-2xl bg-white p-6 text-gray-500">
            Memuat materi Grammar...
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-100 p-4 text-red-700">
            Gagal memuat: {error}
          </div>
        )}

        {!loading && !error && lessons.length === 0 && (
          <div className="rounded-2xl bg-white p-6">
            <h3 className="font-bold">
              Materi {level} belum tersedia
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              Materi untuk level ini akan ditampilkan setelah tersedia di database.
            </p>
          </div>
        )}

        {!loading && !error && lessons.length > 0 && (
          <div className="grid gap-3 md:grid-cols-2">
            {lessons.map((item) => {
              const isDone = completed.includes(item.lesson_number);

              return (
                <button
                  key={item.id}
                  onClick={() => setSelected(item)}
                  className={`rounded-2xl border p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                    selected?.id === item.id
                      ? "border-[#972638] bg-[#fff9f7]"
                      : "border-transparent bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[#972638]">
                      LESSON {String(item.lesson_number).padStart(2, "0")}
                    </p>
                    <span
                      className={`text-xs font-bold ${
                        isDone ? "text-green-600" : "text-gray-400"
                      }`}
                    >
                      {isDone ? "âœ“ SELESAI" : "BELUM DIPERLAJARI"}
                    </span>
                  </div>

                  <h3 className="mt-3 text-xl font-bold">
                    {item.title}
                  </h3>

                  <p className="mt-2 text-sm text-gray-600">
                    {item.pattern}
                  </p>

                  <p className="mt-4 text-sm font-semibold text-[#972638]">
                    Pelajari materi â†’
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {selected && (
          <section className="mt-8 rounded-2xl border border-[#eadbd5] bg-white p-6 shadow-sm">

            <button
              onClick={() => setSelected(null)}
              className="mb-6 text-sm font-semibold text-[#972638]"
            >
              â† Kembali ke daftar materi
            </button>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-bold text-[#972638]">
                {selected.jlpt_level} Â· LESSON {selected.lesson_number}
              </p>

              <span className="rounded-full bg-[#f8eeeb] px-4 py-2 text-xs font-bold text-[#972638]">
                Japanese Grammar
              </span>
            </div>

            <h2 className="mt-4 text-3xl font-bold">
              {selected.title}
            </h2>

            <div className="mt-6 rounded-xl bg-[#faf8f4] p-5">
              <p className="text-sm font-semibold text-gray-500">
                POLA GRAMMAR
              </p>
              <h3 className="mt-2 text-xl font-bold">
                {selected.pattern}
              </h3>
              <p className="mt-3 leading-7">
                Arti: {selected.meaning || "-"}
              </p>
            </div>

            <div className="mt-6">
              <h3 className="text-lg font-bold">
                Penjelasan Materi
              </h3>
              <p className="mt-3 whitespace-pre-line leading-8 text-gray-600">
                {selected.explanation || "Belum ada penjelasan."}
              </p>
            </div>

            <div className="mt-6 rounded-xl border border-gray-100 p-5">
              <p className="text-xs font-bold tracking-widest text-[#972638]">
                CONTOH KALIMAT
              </p>

              <p className="mt-5 text-2xl font-bold">
                {selected.example_japanese || "-"}
              </p>

              {selected.example_reading && (
                <p className="mt-3 text-gray-600">
                  Hiragana: {selected.example_reading}
                </p>
              )}

              {selected.example_romaji && (
                <p className="mt-2 text-gray-500">
                  Romaji: {selected.example_romaji}
                </p>
              )}

              <div className="mt-5 rounded-lg bg-[#faf8f4] p-4">
                <p className="text-xs font-bold text-gray-500">
                  TERJEMAHAN
                </p>
                <p className="mt-2 font-semibold text-[#972638]">
                  {selected.example_meaning || "-"}
                </p>
              </div>
            </div>


{!userId && (
  <Link
    href="/login"
    className="mt-6 block w-full rounded-xl bg-[#972638] px-5 py-4 text-center font-bold text-white transition hover:bg-[#7c1e2e]"
  >
    Login untuk Menyimpan Progres
  </Link>
)}

            <button
              onClick={markCompleted}
              disabled={
                saving ||
                completed.includes(selected.lesson_number) ||
                !userId
              }
              className="mt-6 w-full rounded-xl bg-[#972638] px-5 py-4 font-bold text-white transition hover:bg-[#7c1e2e] disabled:cursor-not-allowed disabled:bg-green-700"
            >
              {saving
                ? "Menyimpan progres..."
                : completed.includes(selected.lesson_number)
                ? "âœ“ Materi Sudah Selesai"
                : !userId
                ? "Login untuk Menyimpan Progres"
                : "Tandai Materi Selesai"}
            </button>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => selectLesson(selectedIndex - 1)}
                disabled={selectedIndex <= 0}
                className="flex-1 rounded-xl border border-gray-200 px-4 py-3 font-semibold disabled:opacity-30"
              >
                â† Sebelumnya
              </button>

              <button
                onClick={() => selectLesson(selectedIndex + 1)}
                disabled={selectedIndex >= lessons.length - 1}
                className="flex-1 rounded-xl bg-[#972638] px-4 py-3 font-semibold text-white disabled:opacity-30"
              >
                Berikutnya â†’
              </button>
            </div>

          </section>
        )}

        <footer className="mt-12 border-t border-gray-200 py-6 text-center text-sm text-gray-400">
          NIHORA Japanese Learning Platform
        </footer>

      </div>
    </main>
  );
}

