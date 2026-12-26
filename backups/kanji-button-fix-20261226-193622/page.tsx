
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { recordLessonProgress } from "@/lib/progress";

type Kanji = {
  id: number;
  character: string;
  meaning: string;
  onyomi: string | null;
  kunyomi: string | null;
  jlpt_level: string;
};

export default function KanjiLearnPage() {
  const [kanjiList, setKanjiList] = useState<Kanji[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [learnedIds, setLearnedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchKanji() {
      const { data, error } = await supabase
        .from("kanji")
        .select("id, character, meaning, onyomi, kunyomi, jlpt_level")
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

  const currentKanji = kanjiList[currentIndex];

  function speakReading(reading: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setError("Fitur audio tidak didukung browser ini.");
      return;
    }

    const utterance = new SpeechSynthesisUtterance(reading);
    utterance.lang = "ja-JP";
    utterance.rate = 0.85;

    const japaneseVoice = window.speechSynthesis
      .getVoices()
      .find((voice) => voice.lang.toLowerCase().startsWith("ja"));

    if (japaneseVoice) {
      utterance.voice = japaneseVoice;
    }

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  function renderReadings(readings: string | null) {
    if (!readings) {
      return <span className="text-slate-400">Belum tersedia</span>;
    }

    const parts = readings
      .split(/[・/]/)
      .map((part) => part.trim())
      .filter(Boolean);

    return (
      <div className="flex flex-wrap gap-2">
        {parts.map((reading, index) => (
          <button
            key={`${reading}-${index}`}
            onClick={() => speakReading(reading)}
            className="rounded-lg bg-indigo-50 px-3 py-2 text-indigo-700 hover:bg-indigo-100"
            title={`Dengarkan ${reading}`}
          >
            {reading} 🔊
          </button>
        ))}
      </div>
    );
  }

  function revealAnswer() {
    setRevealed(true);
  }

  async function markCurrentLearned() {
    if (!currentKanji || saving || learnedIds.includes(currentKanji.id)) return;

    setSaving(true);

    try {
      const result = await recordLessonProgress(
        "kanji",
        String(currentKanji.id)
      );

      if (!result.success) {
        const { data } = await supabase.auth.getSession();

        alert(
          !data.session
            ? "Login terlebih dahulu agar progres Kanji tersimpan."
            : "Progres gagal disimpan. Silakan coba lagi."
        );
        return;
      }

      setLearnedIds((previous) =>
        previous.includes(currentKanji.id)
          ? previous
          : [...previous, currentKanji.id]
      );
    } catch {
      alert("Terjadi kesalahan saat menyimpan progres Kanji.");
    } finally {
      setSaving(false);
    }
  }

  function goPrevious() {
    setCurrentIndex((index) => Math.max(0, index - 1));
    setRevealed(false);
  }

  function goNext() {
    setCurrentIndex((index) =>
      Math.min(kanjiList.length - 1, index + 1)
    );
    setRevealed(false);
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-lg font-medium text-indigo-600">
          Memuat materi Kanji...
        </p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-slate-50 p-8">
        <div className="mx-auto max-w-xl rounded-2xl bg-white p-6 shadow">
          <h1 className="text-xl font-bold text-red-600">
            Terjadi kesalahan
          </h1>
          <p className="mt-3 text-slate-600">{error}</p>
          <Link
            href="/kanji"
            className="mt-5 inline-block font-semibold text-indigo-600"
          >
            ← Kembali ke daftar Kanji
          </Link>
        </div>
      </main>
    );
  }

  if (kanjiList.length === 0) {
    return (
      <main className="min-h-screen bg-slate-50 p-8">
        <p className="text-slate-700">Belum ada data Kanji di Supabase.</p>
        <Link href="/kanji" className="mt-4 inline-block text-indigo-600">
          Kembali ke daftar Kanji
        </Link>
      </main>
    );
  }

  const progress = ((currentIndex + 1) / kanjiList.length) * 100;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/kanji"
          className="font-semibold text-indigo-600 hover:text-indigo-800"
        >
          ← Kembali ke daftar Kanji
        </Link>

        <header className="mt-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
            NIHORA Learning
          </p>
          <h1 className="mt-2 text-3xl font-bold">Mode Belajar Kanji</h1>
          <p className="mt-2 text-slate-500">
            Pelajari Kanji satu per satu dengan kartu belajar.
          </p>
        </header>

        <section className="mt-8 rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-sm font-medium text-slate-600">
            <span>Progres belajar</span>
            <span>
              {currentIndex + 1} / {kanjiList.length}
            </span>
          </div>

          <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </section>

        <section className="mt-6 rounded-3xl border border-slate-100 bg-white p-6 text-center shadow-sm sm:p-10">
          <span className="inline-block rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700">
            {currentKanji.jlpt_level}
          </span>

          <div className="my-8">
            <p className="text-sm text-slate-400">Kanji</p>
            <div className="mt-3 text-8xl font-bold text-slate-900 sm:text-9xl">
              {currentKanji.character}
            </div>
          </div>

          {!revealed ? (
            <button
              onClick={revealAnswer}
              disabled={saving}
              className="w-full rounded-xl bg-indigo-600 px-6 py-4 font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "Tampilkan Jawaban"}
            </button>
          ) : (
            <div className="space-y-5 text-left">
              <div className="rounded-xl bg-indigo-50 p-5">
                <p className="text-sm font-semibold text-indigo-600">
                  Arti
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {currentKanji.meaning || "Belum tersedia"}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-5">
                <p className="mb-3 text-sm font-semibold text-slate-500">
                  On'yomi (音読み)
                </p>
                {renderReadings(currentKanji.onyomi)}
              </div>

              <div className="rounded-xl bg-slate-50 p-5">
                <p className="mb-3 text-sm font-semibold text-slate-500">
                  Kun'yomi (訓読み)
                </p>
                {renderReadings(currentKanji.kunyomi)}
              </div>

              <button
                onClick={() => setRevealed(false)}
                className="w-full rounded-xl border border-indigo-200 px-5 py-3 font-semibold text-indigo-700 hover:bg-indigo-50"
              >
                <button
                  onClick={markCurrentLearned}
                  disabled={saving || learnedIds.includes(currentKanji.id)}
                  className={`w-full rounded-xl px-5 py-3 font-semibold transition disabled:opacity-60 ${
                    learnedIds.includes(currentKanji.id)
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-indigo-600 text-white hover:bg-indigo-700"
                  }`}
                >
                  {saving
                    ? "Menyimpan..."
                    : learnedIds.includes(currentKanji.id)
                      ? "Sudah Dipelajari ✓"
                      : "Tandai Sudah Dipelajari"}
                </button>

                Sembunyikan Jawaban
              </button>
            </div>
          )}
        </section>

        <div className="mt-6 grid grid-cols-2 gap-4">
          <button
            onClick={goPrevious}
            disabled={currentIndex === 0}
            className="rounded-xl border border-slate-200 bg-white px-5 py-4 font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            ← Sebelumnya
          </button>

          <button
            onClick={goNext}
            disabled={currentIndex === kanjiList.length - 1}
            className="rounded-xl bg-indigo-600 px-5 py-4 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Berikutnya →
          </button>
        </div>

        {currentIndex === kanjiList.length - 1 && (
          <div className="mt-6 rounded-2xl bg-emerald-50 p-5 text-center">
            <p className="text-lg font-bold text-emerald-700">
              Kamu sudah sampai di Kanji terakhir!
            </p>
            <p className="mt-1 text-sm text-emerald-600">
              Hebat! Kamu telah mempelajari seluruh {kanjiList.length} Kanji.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}

