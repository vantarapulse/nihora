
"use client";

import { useEffect, useRef, useState } from "react";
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

type Question = {
  kanji: Kanji;
  options: string[];
  correctAnswer: string;
};

export default function KanjiQuizPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState("");
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [jlptLevel, setJlptLevel] = useState("N5");
  const [seconds, setSeconds] = useState(600);
  const [userId, setUserId] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);

  const scoreRef = useRef(0);
  const savedRef = useRef(false);

  useEffect(() => {
    let active = true;

    async function getUser() {
      const { data, error } = await supabase.auth.getUser();

      if (!active) return;

      if (error) {
        setError("Gagal memeriksa login: " + error.message);
      }

      setUserId(data.user?.id ?? null);
      setAuthChecked(true);
    }

    getUser();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (loading || finished || questions.length === 0) return;

    const timer = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setFinished(true);
          setShowExplanation(false);
          return 0;
        }

        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, finished, questions.length]);

  async function startQuiz() {
    setLoading(true);
    setError("");
    setFinished(false);
    setSaved(false);
    savedRef.current = false;
    scoreRef.current = 0;
    setScore(0);
    setCurrent(0);
    setSelected("");
    setShowExplanation(false);
    setSeconds(600);
    setQuestions([]);

    const { data, error } = await supabase
      .from("kanji")
      .select("*")
      .eq("jlpt_level", jlptLevel);

    if (error) {
      setError("Gagal mengambil data Kanji: " + error.message);
      setLoading(false);
      return;
    }

    const allKanji = (data ?? []) as Kanji[];

    if (allKanji.length < 4) {
      setError("Data Kanji level ini belum cukup. Minimal 4 Kanji diperlukan.");
      setLoading(false);
      return;
    }

    const shuffled = [...allKanji].sort(() => Math.random() - 0.5);
    const selectedQuestions = shuffled.slice(0, Math.min(10, shuffled.length));

    const generated: Question[] = selectedQuestions.map((kanji) => {
      const wrongAnswers = allKanji
        .filter((item) => item.id !== kanji.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map((item) => item.meaning);

      const options = [kanji.meaning, ...wrongAnswers]
        .sort(() => Math.random() - 0.5);

      return {
        kanji,
        options,
        correctAnswer: kanji.meaning,
      };
    });

    setQuestions(generated);
    setLoading(false);
  }

  function answerQuestion(answer: string) {
    if (selected || finished || showExplanation) return;

    const question = questions[current];
    if (!question) return;

    setSelected(answer);

    const correct = answer === question.correctAnswer;

    if (correct) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
    }

    setShowExplanation(true);
  }

  function nextQuestion() {
    if (current + 1 >= questions.length) {
      setFinished(true);
      setShowExplanation(false);
      return;
    }

    setCurrent((prev) => prev + 1);
    setSelected("");
    setShowExplanation(false);
  }

  async function saveResult() {
    if (savedRef.current || saving || !userId || questions.length === 0) {
      return;
    }

    savedRef.current = true;
    setSaving(true);
    setError("");

    const { error } = await supabase
      .from("quiz_results")
      .insert({
        user_id: userId,
        jlpt_level: jlptLevel,
        score: scoreRef.current,
        total_questions: questions.length,
        quiz_type: "kanji",
      });

    if (error) {
      savedRef.current = false;
      setError("Gagal menyimpan hasil: " + error.message);
    } else {
      setSaved(true);
    }

    setSaving(false);
  }

  useEffect(() => {
    if (finished && questions.length > 0 && userId && !savedRef.current) {
      saveResult();
    }
  }, [finished, questions.length, userId]);

  const percentage =
    questions.length > 0
      ? Math.round((score / questions.length) * 100)
      : 0;

  const timeDisplay = `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

  if (!authChecked) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="font-semibold text-indigo-600">
          Memeriksa sesi pengguna...
        </p>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="font-semibold text-indigo-600">
          Memuat soal Kanji...
        </p>
      </main>
    );
  }

  const question = questions[current];

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-2xl">
        <Link href="/kanji" className="font-semibold text-indigo-600">
          ← Kembali ke Kanji
        </Link>

        <header className="mt-6">
          <p className="text-sm font-bold tracking-widest text-indigo-600">
            NIHORA LEARNING
          </p>
          <h1 className="mt-2 text-3xl font-black">
            Kanji Challenge
          </h1>
          <p className="mt-2 text-slate-500">
            Uji dan tingkatkan pemahaman Kanji bahasa Jepang.
          </p>
        </header>

        {!finished && questions.length === 0 && (
          <section className="mt-8 rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">Pilih Level JLPT</h2>

            <select
              value={jlptLevel}
              onChange={(e) => setJlptLevel(e.target.value)}
              className="mt-4 w-full rounded-xl border p-3"
            >
              {["N5", "N4", "N3", "N2", "N1"].map((level) => (
                <option key={level} value={level}>
                  JLPT {level}
                </option>
              ))}
            </select>

            <button
              onClick={startQuiz}
              className="mt-5 w-full rounded-xl bg-indigo-600 py-4 font-bold text-white hover:bg-indigo-700"
            >
              Mulai Kuis
            </button>

            {error && (
              <p className="mt-4 text-sm text-red-600">{error}</p>
            )}

            {!userId && (
              <p className="mt-3 text-sm text-amber-600">
                Login diperlukan untuk menyimpan XP dan riwayat kuis.
              </p>
            )}
          </section>
        )}

        {!finished && question && (
          <section className="mt-8 rounded-3xl bg-white p-6 shadow-sm">
            <div className="flex justify-between text-sm font-semibold">
              <span>Soal {current + 1} / {questions.length}</span>
              <span className={seconds <= 60 ? "text-red-600" : "text-indigo-600"}>
                ⏱ {timeDisplay}
              </span>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{
                  width: `${((current + 1) / questions.length) * 100}%`,
                }}
              />
            </div>

            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-slate-500">
                Apa arti Kanji berikut?
              </p>

              <p className="mt-5 text-8xl font-black text-indigo-700">
                {question.kanji.character}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-slate-400">Onyomi</p>
                  <p className="mt-1 font-bold">
                    {question.kanji.onyomi || "—"}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-slate-400">Kunyomi</p>
                  <p className="mt-1 font-bold">
                    {question.kanji.kunyomi || "—"}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-3">
              {question.options.map((option, index) => {
                const isCorrect = option === question.correctAnswer;
                const isSelected = selected === option;

                let style =
                  "border-slate-200 bg-white hover:border-indigo-400";

                if (selected && isCorrect) {
                  style = "border-green-500 bg-green-50 text-green-700";
                } else if (selected && isSelected && !isCorrect) {
                  style = "border-red-500 bg-red-50 text-red-700";
                }

                return (
                  <button
                    key={`${current}-${index}`}
                    disabled={!!selected}
                    onClick={() => answerQuestion(option)}
                    className={`rounded-xl border-2 p-4 text-left font-semibold transition ${style}`}
                  >
                    {String.fromCharCode(65 + index)}. {option}
                  </button>
                );
              })}
            </div>

            {showExplanation && (
              <div className="mt-5 rounded-2xl bg-indigo-50 p-5">
                <p className={`font-bold ${selected === question.correctAnswer ? "text-green-700" : "text-red-600"}`}>
                  {selected === question.correctAnswer
                    ? "✓ Jawaban benar!"
                    : "✗ Jawaban belum tepat."}
                </p>

                <p className="mt-3 text-sm font-semibold text-indigo-800">
                  {question.kanji.character} — {question.kanji.meaning}
                </p>

                {question.kanji.vocabulary && (
                  <div className="mt-3">
                    <p className="text-sm font-bold">Kosakata</p>
                    <p className="mt-1 text-lg font-bold">
                      {question.kanji.vocabulary}
                    </p>
                    <p className="text-sm text-slate-600">
                      {question.kanji.vocabulary_reading || ""}
                    </p>
                    <p className="text-sm text-slate-600">
                      {question.kanji.vocabulary_meaning || ""}
                    </p>
                  </div>
                )}

                {question.kanji.example_sentence && (
                  <div className="mt-3 border-t border-indigo-200 pt-3">
                    <p className="text-sm font-bold">Contoh kalimat</p>
                    <p className="mt-2 text-base">
                      {question.kanji.example_sentence}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      {question.kanji.sentence_meaning || ""}
                    </p>
                  </div>
                )}

                <button
                  onClick={nextQuestion}
                  className="mt-5 w-full rounded-xl bg-indigo-600 py-3 font-bold text-white hover:bg-indigo-700"
                >
                  {current + 1 >= questions.length
                    ? "Lihat Hasil"
                    : "Soal Berikutnya →"}
                </button>
              </div>
            )}

            <div className="mt-5 flex justify-between text-sm text-slate-500">
              <span>Skor: {score}</span>
              <span>Level {jlptLevel}</span>
            </div>
          </section>
        )}

        {finished && (
          <section className="mt-8 rounded-3xl bg-white p-7 text-center shadow-sm">
            <div className="text-5xl">🏆</div>

            <h2 className="mt-4 text-3xl font-black">
              Kuis Selesai!
            </h2>

            <p className="mt-5 text-6xl font-black text-indigo-600">
              {percentage}%
            </p>

            <p className="mt-2 text-slate-500">
              Jawaban benar {score} dari {questions.length} soal.
            </p>

            <div className="mt-6 rounded-2xl bg-indigo-50 p-5">
              <p className="font-bold text-indigo-700">
                {percentage >= 80
                  ? "Luar biasa! Pemahaman Kanji kamu bagus."
                  : percentage >= 60
                  ? "Bagus! Terus tingkatkan kemampuanmu."
                  : "Tetap semangat! Ayo belajar lagi."}
              </p>
            </div>

            {saving && (
              <p className="mt-4 text-sm text-indigo-600">
                Menyimpan hasil kuis...
              </p>
            )}

            {error && (
              <p className="mt-4 text-sm text-red-600">{error}</p>
            )}

            {!userId && (
              <p className="mt-4 text-sm text-amber-600">
                Login diperlukan untuk menyimpan hasil kuis.
              </p>
            )}

            {saved && (
              <p className="mt-4 font-semibold text-green-600">
                ✓ Hasil berhasil disimpan!
              </p>
            )}

            <button
              onClick={() => {
                setQuestions([]);
                setFinished(false);
                setSaved(false);
                savedRef.current = false;
                scoreRef.current = 0;
                setScore(0);
                setCurrent(0);
                setSelected("");
                setShowExplanation(false);
                setSeconds(600);
                setError("");
              }}
              className="mt-7 w-full rounded-xl bg-indigo-600 py-4 font-bold text-white"
            >
              Main Lagi
            </button>

            <Link
              href="/kanji"
              className="mt-4 block font-semibold text-indigo-600"
            >
              Kembali Belajar Kanji
            </Link>

            <Link
              href="/history"
              className="mt-3 block font-semibold text-slate-500"
            >
              Lihat Riwayat Kuis
            </Link>
          </section>
        )}
      </div>
    </main>
  );
}
