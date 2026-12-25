"use client";

import { useEffect, useMemo, useState } from "react";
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
  vocabulary_meaning: string | null;
  example_sentence: string | null;
  sentence_meaning: string | null;
};

const levels = ["SEMUA", "N5", "N4", "N3", "N2", "N1"];

function speakJapanese(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    alert("Browser tidak mendukung audio.");
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ja-JP";
  utterance.rate = 0.85;
  utterance.pitch = 1;

  window.speechSynthesis.speak(utterance);
}

export default function KanjiPage() {
  const [kanjiList, setKanjiList] = useState<Kanji[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("SEMUA");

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

  const levelCounts = useMemo(() => {
    return {
      N5: kanjiList.filter((item) => item.jlpt_level.toUpperCase() === "N5").length,
      N4: kanjiList.filter((item) => item.jlpt_level.toUpperCase() === "N4").length,
      N3: kanjiList.filter((item) => item.jlpt_level.toUpperCase() === "N3").length,
      N2: kanjiList.filter((item) => item.jlpt_level.toUpperCase() === "N2").length,
      N1: kanjiList.filter((item) => item.jlpt_level.toUpperCase() === "N1").length,
    };
  }, [kanjiList]);

  const filteredKanji = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return kanjiList.filter((item) => {
      const matchesLevel =
        selectedLevel === "SEMUA" ||
        item.jlpt_level.toUpperCase() === selectedLevel;

      const searchableText = [
        item.character,
        item.meaning,
        item.onyomi,
        item.kunyomi,
        item.vocabulary,
        item.vocabulary_reading,
        item.vocabulary_meaning,
        item.example_sentence,
        item.sentence_meaning,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesLevel && searchableText.includes(keyword);
    });
  }, [kanjiList, search, selectedLevel]);

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-pink-50 px-4 py-8 text-slate-800 sm:px-6">
      <div className="mx-auto max-w-7xl">

        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-indigo-600 shadow-sm transition hover:bg-indigo-50"
        >
          ← Kembali ke Dashboard
        </Link>

        <section className="mt-7 overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 p-7 text-white shadow-xl sm:p-10">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <span className="rounded-full bg-white/20 px-4 py-2 text-xs font-bold tracking-wider">
                NIHORA JAPANESE LEARNING
              </span>

              <h1 className="mt-5 text-4xl font-black sm:text-5xl">
                Belajar Kanji 漢字
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-indigo-100 sm:text-base">
                Kuasai karakter Jepang, pelajari cara membaca, arti,
                kosakata, dan contoh kalimat secara bertahap.
              </p>
            </div>

            <div className="rounded-2xl bg-white/15 p-5 text-center backdrop-blur-sm">
              <p className="text-sm font-medium text-indigo-100">
                Total Kanji
              </p>
              <p className="mt-1 text-5xl font-black">
                {kanjiList.length}
              </p>
              <p className="mt-1 text-xs text-indigo-100">
                Karakter tersedia
              </p>
            </div>
          </div>
        </section>

        <section className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {(["N5", "N4", "N3", "N2", "N1"] as const).map((level, index) => {
            const backgrounds = [
              "from-emerald-400 to-teal-500",
              "from-blue-400 to-indigo-500",
              "from-violet-400 to-purple-500",
              "from-orange-400 to-pink-500",
              "from-rose-400 to-red-500",
            ];

            return (
              <button
                key={level}
                onClick={() => setSelectedLevel(level)}
                className={`rounded-2xl bg-gradient-to-br ${backgrounds[index]} p-4 text-left text-white shadow-md transition hover:-translate-y-1 hover:shadow-lg ${
                  selectedLevel === level ? "ring-4 ring-indigo-200" : ""
                }`}
              >
                <p className="text-xs font-bold text-white/80">
                  JLPT LEVEL
                </p>
                <p className="mt-1 text-2xl font-black">{level}</p>
                <p className="mt-1 text-sm font-semibold">
                  {levelCounts[level]} Kanji
                </p>
              </button>
            );
          })}
        </section>

        <section className="mt-8 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-black">Pustaka Kanji</h2>
              <p className="mt-1 text-sm text-slate-500">
                Cari dan pelajari karakter Jepang.
              </p>
            </div>

            <button
              onClick={() => {
                setSelectedLevel("SEMUA");
                setSearch("");
              }}
              className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-600 transition hover:bg-indigo-100 hover:text-indigo-700"
            >
              Reset Filter
            </button>
          </div>

          <div className="mt-5">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari Kanji, arti, Onyomi, Kunyomi, kosakata..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50"
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {levels.map((level) => (
              <button
                key={level}
                onClick={() => setSelectedLevel(level)}
                className={`rounded-full px-5 py-2 text-sm font-bold transition ${
                  selectedLevel === level
                    ? "bg-indigo-600 text-white shadow-md"
                    : "bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600"
                }`}
              >
                {level === "SEMUA" ? "Semua Level" : level}
              </button>
            ))}
          </div>

          <p className="mt-4 text-sm text-slate-500">
            Menampilkan{" "}
            <span className="font-black text-indigo-600">
              {filteredKanji.length}
            </span>{" "}
            dari {kanjiList.length} Kanji
          </p>
        </section>

        {loading && (
          <div className="py-20 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
            <p className="mt-4 font-semibold text-slate-500">
              Memuat data Kanji NIHORA...
            </p>
          </div>
        )}

        {error && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700">
            <p className="font-bold">Gagal memuat Kanji</p>
            <p className="mt-2 text-sm">{error}</p>
          </div>
        )}

        {!loading && !error && filteredKanji.length > 0 && (
          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredKanji.map((item) => (
              <article
                key={item.id}
                className="group overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="bg-gradient-to-br from-indigo-50 via-violet-50 to-pink-50 p-6">
                  <div className="flex items-start justify-between">
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-indigo-600 shadow-sm">
                      JLPT {item.jlpt_level}
                    </span>
                    <span className="text-xs font-semibold text-slate-400">
                      #{item.id}
                    </span>
                  </div>

                  <div className="py-5 text-center">
                    <h3 className="text-7xl font-black text-indigo-700 transition group-hover:scale-110">
                      {item.character}
                    </h3>
                    <button
                      type="button"
                      onClick={() => speakJapanese(item.character)}
                      className="mt-3 rounded-full bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700"
                    >
                      🔊 Dengarkan Kanji
                    </button>
                    <p className="mt-3 text-xl font-black text-slate-800">
                      {item.meaning}
                    </p>
                  </div>
                </div>

                <div className="space-y-4 p-5">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-indigo-50 p-3">
                      <p className="text-xs font-bold text-indigo-400">
                        ONYOMI 音読み
                      </p>
                      <p className="mt-1 font-bold text-indigo-800">
                        {item.onyomi || "-"}
                      </p>
                      {item.onyomi && (
                        <button
                          type="button"
                          onClick={() => speakJapanese(item.onyomi!)}
                          className="mt-2 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-bold text-white"
                        >
                          🔊 Audio
                        </button>
                      )}
                    </div>

                    <div className="rounded-xl bg-pink-50 p-3">
                      <p className="text-xs font-bold text-pink-400">
                        KUNYOMI 訓読み
                      </p>
                      <p className="mt-1 font-bold text-pink-800">
                        {item.kunyomi || "-"}
                      </p>
                      {item.kunyomi && (
                        <button
                          type="button"
                          onClick={() => speakJapanese(item.kunyomi!)}
                          className="mt-2 rounded-lg bg-pink-600 px-3 py-1 text-xs font-bold text-white"
                        >
                          🔊 Audio
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-100 p-4">
                    <p className="text-xs font-bold tracking-wide text-slate-400">
                      KOSAKATA 例語
                    </p>
                    <p className="mt-2 text-2xl font-black text-indigo-700">
                      {item.vocabulary || "-"}
                    </p>
                    {item.vocabulary_reading && (
                      <>
                        <p className="mt-1 text-sm font-semibold text-slate-500">
                          {item.vocabulary_reading}
                        </p>
                        <button
                          type="button"
                          onClick={() => speakJapanese(item.vocabulary_reading!)}
                          className="mt-2 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-bold text-white"
                        >
                          🔊 Dengarkan Kosakata
                        </button>
                      </>
                    )}
                    {item.vocabulary_meaning && (
                      <p className="mt-2 text-sm text-slate-600">
                        {item.vocabulary_meaning}
                      </p>
                    )}
                  </div>

                  {item.example_sentence && (
                    <div className="rounded-xl bg-emerald-50 p-4">
                      <p className="text-xs font-bold text-emerald-600">
                        CONTOH KALIMAT 例文
                      </p>
                      <p className="mt-2 text-base font-bold leading-relaxed text-emerald-900">
                        {item.example_sentence}
                      </p>
                      <button
                        type="button"
                        onClick={() => speakJapanese(item.example_sentence!)}
                        className="mt-3 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                      >
                        🔊 Dengarkan Kalimat
                      </button>
                      {item.sentence_meaning && (
                        <p className="mt-2 border-t border-emerald-100 pt-2 text-sm leading-relaxed text-emerald-700">
                          {item.sentence_meaning}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {!loading && !error && filteredKanji.length === 0 && (
          <div className="mt-8 rounded-3xl bg-white p-12 text-center shadow-sm">
            <p className="text-5xl">漢字</p>
            <h3 className="mt-4 text-xl font-black text-slate-800">
              Kanji tidak ditemukan
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Coba kata kunci atau level JLPT yang berbeda.
            </p>
          </div>
        )}

        <footer className="mt-12 border-t border-slate-200 py-6 text-center text-xs text-slate-400">
          NIHORA © 2026 · Learn Japanese, Build Your Future.
        </footer>
      </div>
    </main>
  );
}
