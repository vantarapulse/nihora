"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type QuizResult = {
  id: number;
  user_id: string;
  jlpt_level: string;
  score: number;
  total_questions: number;
  completed_at: string;
  quiz_type: string | null;
};

export default function HistoryPage() {
  const [results, setResults] = useState<QuizResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [levelFilter, setLevelFilter] = useState("Semua");
  const [typeFilter, setTypeFilter] = useState("Semua");

  useEffect(() => {
    async function loadHistory() {
      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) {
          setError("Silakan login terlebih dahulu.");
          return;
        }

        const { data, error: queryError } = await supabase
          .from("quiz_results")
          .select("*")
          .eq("user_id", user.id)
          .order("completed_at", { ascending: false });

        if (queryError) throw queryError;

        setResults((data || []) as QuizResult[]);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal memuat riwayat."
        );
      } finally {
        setLoading(false);
      }
    }

    loadHistory();
  }, []);

  const filteredResults = useMemo(() => {
    return results.filter((item) => {
      const matchLevel =
        levelFilter === "Semua" || item.jlpt_level === levelFilter;

      const matchType =
        typeFilter === "Semua" ||
        (item.quiz_type || "practice") === typeFilter;

      return matchLevel && matchType;
    });
  }, [results, levelFilter, typeFilter]);

  const percentages = results.map((item) =>
    item.total_questions > 0
      ? Math.round((item.score / item.total_questions) * 100)
      : 0
  );

  const average =
    percentages.length > 0
      ? Math.round(
          percentages.reduce((sum, value) => sum + value, 0) /
            percentages.length
        )
      : 0;

  const highest = percentages.length > 0
    ? Math.max(...percentages)
    : 0;

  const latestLevel = results.length > 0
    ? results[0].jlpt_level
    : "-";

  const levels = Array.from(
    new Set(results.map((item) => item.jlpt_level))
  );

  const types = Array.from(
    new Set(results.map((item) => item.quiz_type || "practice"))
  );

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl">

        <Link
          href="/"
          className="text-sm font-semibold text-indigo-600 hover:text-indigo-800"
        >
          ← Kembali ke Beranda
        </Link>

        <header className="mb-8 mt-6">
          <p className="text-sm font-bold uppercase tracking-widest text-indigo-600">
            NIHORA Learning Platform
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-slate-800 sm:text-4xl">
            Riwayat Ujian
          </h1>

          <p className="mt-2 text-slate-500">
            Evaluasi hasil belajar dan pantau perkembangan kemampuan bahasa Jepang.
          </p>
        </header>

        {loading && (
          <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
            Memuat riwayat ujian...
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-800">
            <p className="font-semibold">{error}</p>
            <Link href="/login" className="mt-3 inline-block font-bold underline">
              Login NIHORA
            </Link>
          </div>
        )}

        {!loading && !error && (
          <>
            <section className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">

              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Total Ujian</p>
                <p className="mt-2 text-3xl font-extrabold text-indigo-600">
                  {results.length}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Seluruh ujian
                </p>
              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Rata-rata Nilai</p>
                <p className="mt-2 text-3xl font-extrabold text-blue-600">
                  {average}%
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Semua hasil ujian
                </p>
              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Nilai Tertinggi</p>
                <p className="mt-2 text-3xl font-extrabold text-emerald-600">
                  {highest}%
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Pencapaian terbaik
                </p>
              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Level Terakhir</p>
                <p className="mt-2 text-3xl font-extrabold text-violet-600">
                  {latestLevel}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Ujian terbaru
                </p>
              </div>

            </section>

            <section className="mb-6 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white shadow-sm">
              <h2 className="text-lg font-bold">
                Terus Tingkatkan Kemampuan Bahasa Jepang!
              </h2>
              <p className="mt-2 text-sm text-indigo-100">
                Rata-rata hasil ujian kamu adalah {average}%.
                {average >= 80
                  ? " Pertahankan prestasi belajarmu!"
                  : " Terus berlatih agar hasil belajarmu semakin baik."}
              </p>
              <Link
                href="/quiz"
                className="mt-5 inline-block rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 hover:bg-indigo-50"
              >
                Mulai Ujian Baru →
              </Link>
            </section>

            <section className="overflow-hidden rounded-2xl bg-white shadow-sm">

              <div className="border-b border-slate-100 p-6">
                <h2 className="text-xl font-bold text-slate-800">
                  Daftar Hasil Ujian
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Seluruh hasil ujian yang tersimpan di akun kamu.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-600">
                    Filter Level JLPT
                  </label>
                  <select
                    value={levelFilter}
                    onChange={(e) => setLevelFilter(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  >
                    <option value="Semua">Semua Level</option>
                    {levels.map((level) => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-600">
                    Filter Jenis Ujian
                  </label>
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  >
                    <option value="Semua">Semua Jenis</option>
                    {types.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

              </div>

              {results.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="text-lg font-bold text-slate-700">
                    Belum Ada Riwayat Ujian
                  </p>
                  <p className="mt-2 text-sm text-slate-500">
                    Mulai ujian pertamamu untuk mencatat hasil belajar.
                  </p>
                  <Link
                    href="/quiz"
                    className="mt-5 inline-block rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white"
                  >
                    Mulai Ujian
                  </Link>
                </div>
              ) : filteredResults.length === 0 ? (
                <div className="p-10 text-center text-slate-500">
                  Tidak ada hasil yang sesuai dengan filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-500">
                      <tr>
                        <th className="whitespace-nowrap px-5 py-4">Tanggal</th>
                        <th className="px-5 py-4">Level</th>
                        <th className="px-5 py-4">Jenis</th>
                        <th className="px-5 py-4">Nilai</th>
                        <th className="px-5 py-4">Persentase</th>
                        <th className="px-5 py-4">Status</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {filteredResults.map((item) => {
                        const percentage =
                          item.total_questions > 0
                            ? Math.round(
                                (item.score / item.total_questions) * 100
                              )
                            : 0;

                        return (
                          <tr key={item.id} className="hover:bg-slate-50">

                            <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                              {new Date(item.completed_at).toLocaleString(
                                "id-ID",
                                {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                }
                              )}
                            </td>

                            <td className="px-5 py-4 font-bold text-indigo-600">
                              {item.jlpt_level}
                            </td>

                            <td className="px-5 py-4 text-slate-600">
                              {item.quiz_type || "practice"}
                            </td>

                            <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-700">
                              {item.score}/{item.total_questions}
                            </td>

                            <td className="px-5 py-4 font-bold text-slate-700">
                              {percentage}%
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${
                                  percentage >= 80
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-amber-100 text-amber-700"
                                }`}
                              >
                                {percentage >= 80 ? "Baik" : "Perlu Latihan"}
                              </span>
                            </td>

                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="border-t border-slate-100 px-6 py-4 text-xs text-slate-400">
                Menampilkan {filteredResults.length} dari {results.length} hasil ujian.
              </div>

            </section>

            <div className="mt-8 text-center">
              <Link
                href="/statistics"
                className="font-semibold text-indigo-600 hover:underline"
              >
                Lihat Statistik Belajar →
              </Link>
            </div>

          </>
        )}

      </div>
    </main>
  );
}