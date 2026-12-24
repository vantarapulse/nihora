
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Kanji = {
  id: number;
  character: string;
  meaning: string;
  onyomi: string | null;
  kunyomi: string | null;
  jlpt_level: string;
  vocabulary: string | null;
  vocabulary_reading: string | null;
};

export default function KanjiPage() {
  const [kanjiList, setKanjiList] = useState<Kanji[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function fetchKanji() {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("kanji")
        .select("*")
        .order("id", { ascending: true });

      if (error) {
        setError(error.message);
      } else {
        setKanjiList((data ?? []) as Kanji[]);
      }

      setLoading(false);
    }

    fetchKanji();
  }, []);

  const filteredKanji = kanjiList.filter((item) => {
    const keyword = search.toLowerCase();

    return (
      item.character.includes(search) ||
      item.meaning.toLowerCase().includes(keyword) ||
      (item.onyomi ?? "").toLowerCase().includes(keyword) ||
      (item.kunyomi ?? "").toLowerCase().includes(keyword) ||
      (item.vocabulary ?? "").toLowerCase().includes(keyword)
    );
  });

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-6xl">

        <Link
          href="/"
          className="font-semibold text-indigo-600"
        >
          ← Dashboard
        </Link>

        <div className="mt-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-indigo-600">
              NIHORA Japanese Learning
            </p>

            <h1 className="mt-2 text-3xl font-black">
              Database Kanji
            </h1>

            <p className="mt-2 text-slate-500">
              Pelajari karakter, arti, bacaan dan kosakata Kanji Jepang.
            </p>
          </div>

          <Link
            href="/kanji/quiz"
            className="rounded-xl bg-indigo-600 px-6 py-4 text-center font-bold text-white shadow-sm hover:bg-indigo-700"
          >
            📝 Mulai Kanji Quiz
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Kanji</p>
            <p className="mt-2 text-3xl font-black text-indigo-600">
              {kanjiList.length}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Hasil pencarian</p>
            <p className="mt-2 text-3xl font-black text-indigo-600">
              {filteredKanji.length}
            </p>
          </div>

          <div className="col-span-2 rounded-2xl bg-white p-5 shadow-sm sm:col-span-1">
            <p className="text-sm text-slate-500">Level</p>
            <p className="mt-2 text-3xl font-black text-indigo-600">
              JLPT
            </p>
          </div>
        </div>

        <div className="mt-7">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari Kanji, arti, Onyomi, Kunyomi..."
            className="w-full rounded-xl border border-slate-200 bg-white px-5 py-4 outline-none focus:border-indigo-500"
          />
        </div>

        {loading && (
          <div className="py-16 text-center">
            <p className="font-semibold text-indigo-600">
              Memuat database Kanji...
            </p>
          </div>
        )}

        {error && (
          <div className="mt-6 rounded-xl bg-red-50 p-5 text-red-600">
            Gagal mengambil database Kanji: {error}
          </div>
        )}

        {!loading && !error && kanjiList.length === 0 && (
          <div className="mt-8 rounded-2xl bg-white p-8 text-center">
            <p className="font-bold text-slate-700">
              Database Kanji belum menampilkan data.
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Periksa tabel kanji di Supabase.
            </p>
          </div>
        )}

        {!loading && !error && kanjiList.length > 0 && (
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

            {filteredKanji.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="rounded-lg bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-600">
                      {item.jlpt_level}
                    </span>

                    <h2 className="mt-4 text-6xl font-black text-indigo-700">
                      {item.character}
                    </h2>

                    <p className="mt-2 text-xl font-bold">
                      {item.meaning}
                    </p>
                  </div>

                  <span className="text-xs text-slate-400">
                    #{item.id}
                  </span>
                </div>

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-xs text-slate-400">Onyomi</p>
                    <p className="font-semibold">
                      {item.onyomi || "-"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Kunyomi</p>
                    <p className="font-semibold">
                      {item.kunyomi || "-"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Kosakata</p>
                    <p className="font-bold text-indigo-700">
                      {item.vocabulary || "-"}
                    </p>
                    <p className="text-sm text-slate-500">
                      {item.vocabulary_reading || ""}
                    </p>
                  </div>
                </div>
              </article>
            ))}

          </div>
        )}

        {!loading && !error && kanjiList.length > 0 && filteredKanji.length === 0 && (
          <p className="mt-8 text-center text-slate-500">
            Kanji yang dicari tidak ditemukan.
          </p>
        )}

      </div>
    </main>
  );
}
