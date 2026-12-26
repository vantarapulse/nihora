"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { recordLessonProgress } from "@/lib/progress";

const questions = [
  {
    audio: "おはようございます。",
    choices: ["Selamat pagi", "Selamat malam", "Terima kasih", "Selamat tinggal"],
    answer: 0,
    transcript: "おはようございます。",
    translation: "Selamat pagi.",
    explanation: "おはようございます adalah ungkapan sopan untuk selamat pagi."
  },
  {
    audio: "わたしは がくせいです。",
    choices: ["Saya guru", "Saya pelajar", "Saya dokter", "Saya pegawai"],
    answer: 1,
    transcript: "わたしは がくせいです。",
    translation: "Saya adalah pelajar.",
    explanation: "がくせい (gakusei) berarti pelajar atau mahasiswa."
  },
  {
    audio: "これは わたしの ほんです。",
    choices: ["Ini buku saya", "Itu tas saya", "Ini pena saya", "Itu rumah saya"],
    answer: 0,
    transcript: "これは わたしの ほんです。",
    translation: "Ini adalah buku saya.",
    explanation: "ほん (hon) berarti buku."
  },
  {
    audio: "みずを のみます。",
    choices: ["Makan nasi", "Minum air", "Membaca buku", "Membeli air"],
    answer: 1,
    transcript: "みずを のみます。",
    translation: "Minum air.",
    explanation: "みず berarti air dan のみます berarti minum."
  },
  {
    audio: "きょうは あついです。",
    choices: ["Hari ini dingin", "Besok panas", "Hari ini panas", "Hari ini hujan"],
    answer: 2,
    transcript: "きょうは あついです。",
    translation: "Hari ini panas.",
    explanation: "きょう berarti hari ini dan あつい berarti panas."
  },
  {
    audio: "わたしは にほんごを べんきょうします。",
    choices: ["Saya belajar bahasa Jepang", "Saya mengajar bahasa Inggris", "Saya bekerja di Jepang", "Saya membaca koran"],
    answer: 0,
    transcript: "わたしは にほんごを べんきょうします。",
    translation: "Saya belajar bahasa Jepang.",
    explanation: "べんきょうします berarti belajar."
  },
  {
    audio: "えきは どこですか。",
    choices: ["Di mana stasiun?", "Di mana sekolah?", "Jam berapa sekarang?", "Siapa nama Anda?"],
    answer: 0,
    transcript: "えきは どこですか。",
    translation: "Di mana stasiun?",
    explanation: "えき berarti stasiun dan どこ berarti di mana."
  },
  {
    audio: "まいにち はちじに おきます。",
    choices: ["Saya tidur jam delapan", "Saya bangun jam delapan setiap hari", "Saya bekerja setiap hari", "Saya makan jam delapan"],
    answer: 1,
    transcript: "まいにち はちじに おきます。",
    translation: "Saya bangun jam delapan setiap hari.",
    explanation: "まいにち berarti setiap hari dan おきます berarti bangun."
  },
  {
    audio: "りんごを ふたつ ください。",
    choices: ["Tolong dua apel", "Tolong tiga jeruk", "Saya suka apel", "Saya membeli roti"],
    answer: 0,
    transcript: "りんごを ふたつ ください。",
    translation: "Tolong berikan dua buah apel.",
    explanation: "りんご berarti apel, ふたつ berarti dua buah."
  },
  {
    audio: "あした ともだちに あいます。",
    choices: ["Hari ini bertemu guru", "Besok bertemu teman", "Kemarin bertemu teman", "Besok pergi ke sekolah"],
    answer: 1,
    transcript: "あした ともだちに あいます。",
    translation: "Besok saya bertemu teman.",
    explanation: "あした berarti besok, ともだち berarti teman."
  }
];

export default function ListeningPage() {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");

  const current = questions[index];
  const correct = selected === current.answer;

  useEffect(() => {
    return () => window.speechSynthesis?.cancel();
  }, []);

  function playAudio() {
    if (!("speechSynthesis" in window)) {
      alert("Browser Anda belum mendukung audio.");
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(current.audio);
    utterance.lang = "ja-JP";
    utterance.rate = speed;

    const voices = window.speechSynthesis.getVoices();
    const japaneseVoice = voices.find(
      (voice) => voice.lang.toLowerCase().startsWith("ja")
    );

    if (japaneseVoice) utterance.voice = japaneseVoice;

    window.speechSynthesis.speak(utterance);
  }

  function chooseAnswer(choice: number) {
    if (selected !== null) return;

    setSelected(choice);

    if (choice === current.answer) {
      setScore((previous) => previous + 1);
    }
  }

  async function finishLesson() {
    setSaving(true);
    setSaveError("");

    const result = await recordLessonProgress(
      "listening",
      "n5-listening-01"
    );

    setSaving(false);

    if (result.success) {
      setSaved(true);
      setFinished(true);
    } else {
      setSaveError(result.message || "Gagal menyimpan progres.");
    }
  }

  function nextQuestion() {
    window.speechSynthesis.cancel();

    if (index === questions.length - 1) {
      finishLesson();
      return;
    }

    setIndex((previous) => previous + 1);
    setSelected(null);
  }

  function restart() {
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
    setSaved(false);
    setSaveError("");
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-violet-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-3xl">

        <Link href="/" className="text-sm font-bold text-violet-600 hover:text-pink-600">
          ← Kembali ke Dashboard
        </Link>

        <div className="mt-7 rounded-3xl bg-gradient-to-r from-violet-700 via-purple-600 to-indigo-600 p-7 text-white shadow-xl sm:p-10">
          <div className="text-sm font-bold tracking-widest text-violet-200">
            NIHORA LISTENING ACADEMY
          </div>

          <h1 className="mt-3 text-3xl font-black sm:text-4xl">
            Listening Practice
          </h1>

          <p className="mt-3 text-sm leading-6 text-violet-100">
            Latih kemampuan mendengarkan bahasa Jepang melalui audio,
            percakapan dan latihan JLPT N5.
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            <span className="rounded-full bg-white/20 px-4 py-2 text-xs font-bold">
              JLPT N5
            </span>
            <span className="rounded-full bg-white/20 px-4 py-2 text-xs font-bold">
              10 Questions
            </span>
            <span className="rounded-full bg-white/20 px-4 py-2 text-xs font-bold">
              Japanese Audio
            </span>
          </div>
        </div>

        {!finished ? (
          <section className="mt-7 rounded-3xl border border-slate-100 bg-white p-6 shadow-lg sm:p-9">

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-black text-violet-700">
                QUESTION {index + 1} / {questions.length}
              </span>

              <span className="text-sm font-bold text-slate-500">
                Score: {score}
              </span>
            </div>

            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-pink-500 transition-all"
                style={{ width: `${((index + 1) / questions.length) * 100}%` }}
              />
            </div>

            <div className="mt-9 text-center">
              <div className="text-xs font-black tracking-widest text-slate-400">
                LISTEN CAREFULLY
              </div>

              <h2 className="mt-3 text-2xl font-black text-slate-900">
                Apa yang kamu dengar?
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Dengarkan audio bahasa Jepang, kemudian pilih jawaban yang benar.
              </p>

              <button
                onClick={playAudio}
                className="mx-auto mt-8 flex h-28 w-28 flex-col items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-xl transition hover:scale-105 active:scale-95"
              >
                <span className="text-4xl">🔊</span>
                <span className="mt-1 text-xs font-black">PLAY AUDIO</span>
              </button>

              <div className="mt-5">
                <label className="text-xs font-bold text-slate-500">
                  Kecepatan audio
                </label>

                <div className="mt-2 flex justify-center gap-2">
                  {[0.75, 1].map((value) => (
                    <button
                      key={value}
                      onClick={() => setSpeed(value)}
                      className={`rounded-xl px-5 py-2 text-sm font-bold ${
                        speed === value
                          ? "bg-violet-600 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {value}×
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-9 grid gap-3 sm:grid-cols-2">
              {current.choices.map((choice, i) => (
                <button
                  key={i}
                  disabled={selected !== null}
                  onClick={() => chooseAnswer(i)}
                  className={`rounded-2xl border p-4 text-left text-sm font-bold transition ${
                    selected === i
                      ? i === current.answer
                        ? "border-green-400 bg-green-50 text-green-800"
                        : "border-red-400 bg-red-50 text-red-800"
                      : selected !== null && i === current.answer
                        ? "border-green-400 bg-green-50 text-green-800"
                        : "border-slate-200 bg-white text-slate-700 hover:border-violet-400 hover:bg-violet-50"
                  }`}
                >
                  <span className="mr-3 text-violet-500">
                    {String.fromCharCode(65 + i)}.
                  </span>
                  {choice}
                </button>
              ))}
            </div>

            {selected !== null && (
              <div className="mt-7 rounded-2xl border border-violet-100 bg-violet-50 p-5">
                <h3 className={`font-black ${correct ? "text-green-700" : "text-red-600"}`}>
                  {correct ? "✓ Jawaban benar!" : "✗ Belum tepat"}
                </h3>

                <div className="mt-4">
                  <p className="text-xs font-bold text-slate-500">
                    TRANSCRIPT
                  </p>
                  <p className="mt-2 text-2xl font-black text-slate-900">
                    {current.transcript}
                  </p>
                  <p className="mt-2 text-sm text-slate-700">
                    {current.translation}
                  </p>
                </div>

                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {current.explanation}
                </p>

                <button
                  onClick={nextQuestion}
                  disabled={saving}
                  className="mt-5 w-full rounded-xl bg-violet-600 px-5 py-3 font-black text-white transition hover:bg-violet-700 disabled:opacity-50"
                >
                  {saving
                    ? "Menyimpan progres..."
                    : index === questions.length - 1
                      ? "Selesaikan Listening"
                      : "Pertanyaan Berikutnya →"}
                </button>

                {saveError && (
                  <p className="mt-3 text-sm font-bold text-red-600">
                    {saveError}
                  </p>
                )}
              </div>
            )}
          </section>
        ) : (
          <section className="mt-7 rounded-3xl border border-slate-100 bg-white p-8 text-center shadow-lg sm:p-10">
            <div className="text-6xl">🎧</div>

            <h2 className="mt-5 text-3xl font-black text-slate-900">
              Listening Completed!
            </h2>

            <p className="mt-3 text-slate-500">
              Kamu sudah menyelesaikan latihan Listening JLPT N5.
            </p>

            <div className="my-8 rounded-2xl bg-violet-50 p-7">
              <p className="text-sm font-bold text-violet-600">
                YOUR SCORE
              </p>
              <p className="mt-2 text-5xl font-black text-violet-700">
                {score}/{questions.length}
              </p>
              <p className="mt-2 font-bold text-slate-500">
                {score * 10}% Accuracy
              </p>
            </div>

            <div className="rounded-xl bg-green-50 p-4 text-sm font-bold text-green-700">
              ✓ Progres Listening berhasil disimpan.
              <br />
              ✓ Bonus XP diberikan jika ini penyelesaian pertama.
            </div>

            <button
              onClick={restart}
              className="mt-7 w-full rounded-xl bg-violet-600 px-5 py-3 font-black text-white hover:bg-violet-700"
            >
              Ulangi Listening
            </button>

            <Link
              href="/"
              className="mt-4 block text-sm font-bold text-violet-600"
            >
              Kembali ke Dashboard →
            </Link>
          </section>
        )}

        <p className="mt-7 text-center text-xs text-slate-400">
          NIHORA Japanese Learning Platform · Listening JLPT N5
        </p>
      </div>
    </main>
  );
}
