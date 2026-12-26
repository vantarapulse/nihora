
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

const LEVELS = ["N5", "N4", "N3", "N2", "N1"];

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
  const savingRef = useRef(false);

  useEffect(() => {
    let active = true;

    async function checkUser() {
      const { data, error } = await supabase.auth.getUser();

      if (!active) return;

      if (error) {
        setError("Gagal memeriksa login: " + error.message);
      }

      setUserId(data.user?.id ?? null);
      setAuthChecked(true);
    }

    checkUser();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (loading || finished || questions.length === 0) return;

    const timer = setInterval(() => {
      setSeconds((previous) => {
        if (previous <= 1) {
          clearInterval(timer);
          setFinished(true);
          setShowExplanation(false);
          return 0;
        }

        return previous - 1;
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
    savingRef.current = false;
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

    if (allKanji.length < 20) {
      setError(
        `Data Kanji ${jlptLevel} belum cukup. Minimal 20 Kanji diperlukan untuk membuat kuis.`
      );
      setLoading(false);
      return;
    }

    const shuffled = [...allKanji].sort(
      () => Math.random() - 0.5
    );

    const selectedQuestions = shuffled.slice(
      0,
      Math.min(20, shuffled.length)
    );

    const generated: Question[] = selectedQuestions.map((kanji) => {
      const wrongAnswers = [
        ...new Set(
          allKanji
            .filter(
              (item) =>
                item.id !== kanji.id &&
                item.meaning !== kanji.meaning
            )
            .map((item) => item.meaning)
        ),
      ]
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);

      const options = [
        kanji.meaning,
        ...wrongAnswers,
      ].sort(() => Math.random() - 0.5);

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

    if (answer === question.correctAnswer) {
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

    setCurrent((previous) => previous + 1);
    setSelected("");
    setShowExplanation(false);
  }

  async function saveResult() {
    if (
      savedRef.current ||
      savingRef.current ||
      !userId ||
      questions.length === 0
    ) {
      return;
    }

    savedRef.current = true;
    savingRef.current = true;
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

    savingRef.current = false;
    setSaving(false);
  }

  useEffect(() => {
    if (
      finished &&
      questions.length > 0 &&
      userId &&
      !savedRef.current
    ) {
      saveResult();
    }
  }, [finished, questions.length, userId]);

  function resetQuiz() {
    setQuestions([]);
    setFinished(false);
    setSaved(false);
    savedRef.current = false;
    savingRef.current = false;
    scoreRef.current = 0;

    setScore(0);
    setCurrent(0);
    setSelected("");
    setShowExplanation(false);
    setSeconds(600);
    setError("");
  }

  const percentage =
    questions.length > 0
      ? Math.round((score / questions.length) * 100)
      : 0;

  const timeDisplay = `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0")}:${(seconds % 60)
    .toString()
    .padStart(2, "0")}`;

  const question = questions[current];

  if (!authChecked) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="font-semibold text-indigo-600">
          Memeriksa sesi pengguna...
        </p>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="font-semibold text-indigo-600">
          Memuat soal Kanji...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-2xl">

        <Link
          href="/kanji"
          className="font-semibold text-indigo-600"
        >
          ← Kembali ke Belajar Kanji
        </Link>

        <header className="py-7">
          <h1 className="text-3xl font-black text-slate-900">
            Kanji Quiz
          </h1>
          <p className="mt-2 text-slate-500">
            Uji pemahaman Kanji dan tingkatkan kemampuan JLPT kamu.
          </p>
        </header>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {!questions.length && !finished && (
          <section className="rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">
              Pilih Level JLPT
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Pilih tingkat kesulitan Kanji yang ingin kamu latih.
            </p>

            <div className="mt-6 grid grid-cols-5 gap-2">
              {LEVELS.map((level) => (
                <button
                  key={level}
                  onClick={() => setJlptLevel(level)}
                  className={`rounded-xl border-2 py-3 font-bold transition ${
                    jlptLevel === level
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-indigo-400"
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>

            <div className="mt-6 rounded-2xl bg-indigo-50 p-5">
              <p className="font-bold text-indigo-800">
                Informasi Kuis
              </p>

              <div className="mt-3 space-y-2 text-sm text-indigo-700">
                <p>Jumlah soal: Maksimal 10 soal</p>
                <p>Waktu pengerjaan: 10 menit</p>
                <p>Jenis soal: Pilihan ganda</p>
                <p>Pembahasan: Setelah menjawab</p>
              </div>
            </div>

            {!userId && (
              <p className="mt-4 text-sm text-amber-600">
                Kamu bisa mengerjakan kuis, tetapi perlu login
                untuk menyimpan hasil.
              </p>
            )}

            <button
              onClick={startQuiz}
              className="mt-6 w-full rounded-xl bg-indigo-600 py-4 font-bold text-white transition hover:bg-indigo-700"
            >
              Mulai Kuis {jlptLevel}
            </button>
          </section>
        )}

        {questions.length > 0 && !finished && question && (
          <section className="rounded-3xl bg-white p-6 shadow-sm">

            <div className="flex items-center justify-between gap-3">
              <span className="font-bold text-indigo-600">
                Soal {current + 1} / {questions.length}
              </span>

              <span
                className={`rounded-lg px-3 py-2 text-sm font-bold ${
                  seconds <= 60
                    ? "bg-red-100 text-red-600"
                    : "bg-indigo-50 text-indigo-700"
                }`}
              >
                Waktu: {timeDisplay}
              </span>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{
                  width: `${
                    ((current + 1) / questions.length) * 100
                  }%`,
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
                    {question.kanji.onyomi || "-"}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-slate-400">Kunyomi</p>
                  <p className="mt-1 font-bold">
                    {question.kanji.kunyomi || "-"}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-3">
              {question.options.map((option, index) => {
                const isCorrect =
                  option === question.correctAnswer;
                const isSelected = selected === option;

                let style =
                  "border-slate-200 bg-white hover:border-indigo-400";

                if (selected && isCorrect) {
                  style =
                    "border-green-500 bg-green-50 text-green-700";
                } else if (
                  selected &&
                  isSelected &&
                  !isCorrect
                ) {
                  style =
                    "border-red-500 bg-red-50 text-red-700";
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

                <p
                  className={`font-bold ${
                    selected === question.correctAnswer
                      ? "text-green-700"
                      : "text-red-600"
                  }`}
                >
                  {selected === question.correctAnswer
                    ? "Benar! Jawaban kamu tepat."
                    : "Belum tepat. Mari pelajari jawabannya."}
                </p>

                <p className="mt-3 text-sm font-semibold text-indigo-800">
                  {question.kanji.character} -{" "}
                  {question.kanji.meaning}
                </p>

                {question.kanji.vocabulary && (
                  <div className="mt-4">
                    <p className="text-sm font-bold">
                      Kosakata
                    </p>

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
                  <div className="mt-4 border-t border-indigo-200 pt-4">
                    <p className="text-sm font-bold">
                      Contoh Kalimat
                    </p>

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
                    : "Soal Berikutnya"}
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
          <section className="mt-5 rounded-3xl bg-white p-7 text-center shadow-sm">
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
              <p className="mt-4 text-sm text-red-600">
                {error}
              </p>
            )}

            {!userId && (
              <p className="mt-4 text-sm text-amber-600">
                Login diperlukan untuk menyimpan hasil kuis.
              </p>
            )}

            {saved && (
              <p className="mt-4 font-semibold text-green-600">
                Hasil berhasil disimpan!
              </p>
            )}

            <button
              onClick={resetQuiz}
              className="mt-7 w-full rounded-xl bg-indigo-600 py-4 font-bold text-white hover:bg-indigo-700"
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
