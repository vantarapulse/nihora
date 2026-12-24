
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Question = {
  id: number;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: string;
  explanation: string | null;
};

const OPTION_KEYS = ["A", "B", "C", "D"];

export default function QuizPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(600);
  const [saved, setSaved] = useState(false);

  const submitted = useRef(false);

  useEffect(() => {
    async function loadQuestions() {
      const { data, error } = await supabase.rpc(
        "get_random_quiz_questions",
        {
          selected_level: "N5",
          question_limit: 10,
        }
      );

      if (error) {
        setError(error.message);
      } else if (!data || data.length === 0) {
        setError("Belum ada soal JLPT N5 di database.");
      } else {
        setQuestions(data as Question[]);
      }

      setLoading(false);
    }

    void loadQuestions();
  }, []);

  const score = questions.reduce(
    (total, question) =>
      total +
      (answers[question.id] === question.correct_answer ? 1 : 0),
    0
  );

  const percentage =
    questions.length > 0
      ? Math.round((score / questions.length) * 100)
      : 0;

  async function submitQuiz() {
    if (submitted.current || questions.length === 0) return;

    submitted.current = true;
    setFinished(true);
    setSaving(true);
    setError("");

    try {
      const { data, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      const user = data.session?.user;

      if (!user) {
        return;
      }

      const { error: saveError } = await supabase
        .from("quiz_results")
        .insert({
          user_id: user.id,
          jlpt_level: "N5",
          score,
          total_questions: questions.length,
          quiz_type: "practice",
        });

      if (saveError) throw saveError;

      setSaved(true);
    } catch (err) {
      console.error("Quiz save error:", err);

      setError(
        "Nilai berhasil dihitung, tetapi riwayat ujian belum tersimpan."
      );
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (loading || finished || questions.length === 0) return;

    if (seconds <= 0) {
      void submitQuiz();
      return;
    }

    const timer = setTimeout(() => {
      setSeconds((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [seconds, loading, finished, questions.length]);

  function formatTime(value: number) {
    const minutes = Math.floor(value / 60);
    const remaining = value % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remaining
    ).padStart(2, "0")}`;
  }

  function selectAnswer(key: string) {
    setAnswers((previous) => ({
      ...previous,
      [questions[current].id]: key,
    }));
  }

  const question = questions[current];

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf8f4]">
        <div className="text-center">
          <p className="text-3xl">日本語</p>
          <p className="mt-3 font-bold text-[#972638]">
            Memuat soal NIHORA...
          </p>
        </div>
      </main>
    );
  }

  if (error && questions.length === 0) {
    return (
      <main className="min-h-screen bg-[#faf8f4] p-6 text-[#292522]">
        <div className="mx-auto max-w-2xl rounded-2xl bg-white p-7 shadow-sm">
          <h1 className="text-2xl font-black">NIHORA Quiz</h1>
          <p className="mt-4 text-red-600">{error}</p>
          <Link
            href="/"
            className="mt-6 inline-block font-bold text-[#972638]"
          >
            ← Kembali ke Dashboard
          </Link>
        </div>
      </main>
    );
  }

  if (finished) {
    const resultTitle =
      percentage >= 80
        ? "Excellent!"
        : percentage >= 60
        ? "Good Job!"
        : "Keep Practicing!";

    const resultMessage =
      percentage >= 80
        ? "Luar biasa! Kamu memiliki pemahaman yang sangat baik."
        : percentage >= 60
        ? "Bagus! Terus tingkatkan kemampuan bahasa Jepangmu."
        : "Jangan menyerah. Terus berlatih untuk meningkatkan kemampuanmu.";

    return (
      <main className="min-h-screen bg-[#faf8f4] px-4 py-8 text-[#292522]">
        <div className="mx-auto max-w-3xl">

          <div className="rounded-3xl bg-white p-7 text-center shadow-sm sm:p-10">

            <p className="font-bold tracking-widest text-[#972638]">
              NIHORA · JLPT N5
            </p>

            <div className="mt-5 text-5xl">🎓</div>

            <h1 className="mt-4 text-3xl font-black">
              Ujian Selesai!
            </h1>

            <p className="mt-2 font-bold text-[#972638]">
              {resultTitle}
            </p>

            <p className="mt-6 text-6xl font-black text-[#972638]">
              {percentage}%
            </p>

            <p className="mt-3 text-lg font-bold">
              {score} dari {questions.length} jawaban benar
            </p>

            <p className="mt-3 text-sm text-gray-500">
              {resultMessage}
            </p>

            <div className="mt-7 grid grid-cols-2 gap-3">

              <div className="rounded-2xl bg-green-50 p-4">
                <p className="text-sm text-gray-500">Benar</p>
                <p className="mt-1 text-2xl font-black text-green-600">
                  {score}
                </p>
              </div>

              <div className="rounded-2xl bg-red-50 p-4">
                <p className="text-sm text-gray-500">Salah</p>
                <p className="mt-1 text-2xl font-black text-red-600">
                  {questions.length - score}
                </p>
              </div>

            </div>

            {saving && (
              <p className="mt-5 text-sm text-gray-500">
                Menyimpan riwayat ujian...
              </p>
            )}

            {saved && (
              <p className="mt-5 text-sm font-bold text-green-600">
                ✓ Hasil ujian berhasil disimpan!
              </p>
            )}

            {error && (
              <p className="mt-5 text-sm text-red-600">
                {error}
              </p>
            )}

            <div className="mt-8 space-y-4 text-left">

              <h2 className="text-xl font-black">
                Pembahasan Jawaban
              </h2>

              {questions.map((item, index) => {
                const correct =
                  answers[item.id] === item.correct_answer;

                const options = [
                  { key: "A", value: item.option_a },
                  { key: "B", value: item.option_b },
                  { key: "C", value: item.option_c },
                  { key: "D", value: item.option_d },
                ];

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-gray-200 p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-bold">
                        {index + 1}. {item.question}
                      </p>

                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                          correct
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {correct ? "Benar" : "Salah"}
                      </span>
                    </div>

                    <div className="mt-4 space-y-2">
                      {options.map((option) => (
                        <div
                          key={option.key}
                          className={`rounded-lg p-3 text-sm ${
                            option.key === item.correct_answer
                              ? "bg-green-50 font-bold text-green-700"
                              : answers[item.id] === option.key
                              ? "bg-red-50 text-red-700"
                              : "bg-gray-50 text-gray-600"
                          }`}
                        >
                          {option.key}. {option.value}
                          {option.key === item.correct_answer
                            ? " ✓"
                            : ""}
                        </div>
                      ))}
                    </div>

                    <p className="mt-3 text-sm text-gray-500">
                      Jawaban kamu: {answers[item.id] || "Tidak dijawab"}
                    </p>

                    {item.explanation && (
                      <div className="mt-3 rounded-xl bg-[#faf8f4] p-4">
                        <p className="text-xs font-bold text-[#972638]">
                          PEMBAHASAN
                        </p>
                        <p className="mt-2 text-sm leading-relaxed">
                          {item.explanation}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}

            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-3">

              <button
                onClick={() => window.location.reload()}
                className="rounded-xl bg-[#972638] px-7 py-3 font-bold text-white transition hover:bg-[#7e1d2d]"
              >
                Ulangi Ujian
              </button>

              <Link
                href="/"
                className="rounded-xl border border-[#972638] px-7 py-3 font-bold text-[#972638]"
              >
                Dashboard
              </Link>

            </div>

          </div>
        </div>
      </main>
    );
  }

  if (!question) return null;

  const answeredCount = Object.keys(answers).length;

  const options = [
    { key: "A", value: question.option_a },
    { key: "B", value: question.option_b },
    { key: "C", value: question.option_c },
    { key: "D", value: question.option_d },
  ];

  return (
    <main className="min-h-screen bg-[#faf8f4] px-4 py-8 text-[#292522]">

      <div className="mx-auto max-w-3xl">

        <Link href="/" className="font-bold text-[#972638]">
          ← Kembali ke Dashboard
        </Link>

        <div className="mt-7 flex items-center justify-between gap-4">

          <div>
            <p className="text-sm font-bold tracking-widest text-[#972638]">
              NIHORA QUIZ
            </p>

            <h1 className="mt-1 text-2xl font-black">
              JLPT N5 Practice Test
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Japanese Language Proficiency Test
            </p>
          </div>

          <div className={`rounded-xl px-5 py-3 text-center shadow-sm ${
            seconds <= 60 ? "bg-red-50" : "bg-white"
          }`}>

            <p className="text-xs font-bold text-gray-500">
              WAKTU
            </p>

            <p className={`text-xl font-black ${
              seconds <= 60 ? "text-red-600" : "text-[#972638]"
            }`}>
              {formatTime(seconds)}
            </p>

          </div>

        </div>

        <div className="mt-7 h-2 overflow-hidden rounded-full bg-gray-200">
          <div
            className="h-full rounded-full bg-[#972638] transition-all duration-300"
            style={{
              width: `${((current + 1) / questions.length) * 100}%`,
            }}
          />
        </div>

        <div className="mt-3 flex justify-between text-sm text-gray-500">
          <span>
            Soal {current + 1} dari {questions.length}
          </span>

          <span>
            {answeredCount} / {questions.length} dijawab
          </span>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {questions.map((item, index) => (
            <button
              key={item.id}
              onClick={() => setCurrent(index)}
              className={`h-10 w-10 rounded-lg text-sm font-bold transition ${
                current === index
                  ? "bg-[#972638] text-white"
                  : answers[item.id]
                  ? "bg-green-100 text-green-700"
                  : "bg-white text-gray-500"
              }`}
            >
              {index + 1}
            </button>
          ))}
        </div>

        <section className="mt-7 rounded-3xl border border-[#eee7df] bg-white p-6 shadow-sm sm:p-8">

          <p className="text-sm font-bold tracking-widest text-[#a92335]">
            QUESTION {current + 1}
          </p>

          <h2 className="mt-5 text-2xl font-black leading-relaxed">
            {question.question}
          </h2>

          <div className="mt-7 space-y-3">

            {options.map((option) => {
              const selected =
                answers[question.id] === option.key;

              return (
                <button
                  key={option.key}
                  onClick={() => selectAnswer(option.key)}
                  className={`flex w-full items-center gap-4 rounded-xl border p-4 text-left transition ${
                    selected
                      ? "border-[#972638] bg-rose-50"
                      : "border-gray-200 hover:bg-gray-50"
                  }`}
                >

                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-bold ${
                    selected
                      ? "bg-[#972638] text-white"
                      : "bg-gray-100 text-gray-700"
                  }`}>
                    {option.key}
                  </span>

                  <span className="font-semibold">
                    {option.value}
                  </span>

                  {selected && (
                    <span className="ml-auto text-[#972638]">
                      ✓
                    </span>
                  )}

                </button>
              );
            })}

          </div>

          <div className="mt-8 flex flex-wrap justify-between gap-3">

            <button
              disabled={current === 0}
              onClick={() => setCurrent((value) => value - 1)}
              className="rounded-xl border px-5 py-3 font-bold disabled:opacity-30"
            >
              ← Sebelumnya
            </button>

            {current < questions.length - 1 ? (

              <button
                onClick={() => setCurrent((value) => value + 1)}
                className="rounded-xl bg-[#972638] px-6 py-3 font-bold text-white"
              >
                Berikutnya →
              </button>

            ) : (

              <button
                onClick={() => void submitQuiz()}
                disabled={saving}
                className="rounded-xl bg-[#972638] px-6 py-3 font-bold text-white disabled:opacity-50"
              >
                Selesaikan Ujian
              </button>

            )}

          </div>

        </section>

        <p className="mt-5 text-center text-xs text-gray-400">
          NIHORA Japanese Learning Platform · JLPT N5
        </p>

      </div>
    </main>
  );
}
