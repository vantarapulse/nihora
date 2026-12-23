
"use client";

import { useEffect, useState } from "react";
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

export default function QuizPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(600);

  useEffect(() => {
    async function loadQuestions() {
      const { data, error } = await supabase
        .from("quiz_questions")
        .select("*")
        .eq("jlpt_level", "N5")
        .order("id")
        .limit(10);

      if (error) {
        setError(error.message);
      } else if (!data || data.length === 0) {
        setError("Belum ada soal JLPT N5 di database.");
      } else {
        setQuestions(data);
      }

      setLoading(false);
    }

    loadQuestions();
  }, []);

  useEffect(() => {
    if (finished || loading || questions.length === 0) return;

    const timer = setInterval(() => {
      setSeconds((previous) => {
        if (previous <= 1) {
          clearInterval(timer);
          setFinished(true);
          return 0;
        }

        return previous - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [finished, loading, questions.length]);

  const score = questions.reduce(
    (total, question) =>
      total + (answers[question.id] === question.correct_answer ? 1 : 0),
    0
  );

  async function submitQuiz() {
    if (saving || finished) return;

    setSaving(true);
    setFinished(true);

    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      const { error } = await supabase.from("quiz_results").insert({
        user_id: user.id,
        jlpt_level: "N5",
        score,
        total_questions: questions.length,
      });

      if (error) {
        setError("Nilai tampil, tetapi gagal disimpan: " + error.message);
      }
    } else {
      setError("Login diperlukan untuk menyimpan riwayat nilai.");
    }

    setSaving(false);
  }

  const question = questions[current];

  const formatTime = (value: number) => {
    const minutes = Math.floor(value / 60);
    const remaining = value % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remaining
    ).padStart(2, "0")}`;
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf8f4]">
        <p className="font-bold text-[#972638]">
          Memuat soal NIHORA...
        </p>
      </main>
    );
  }

  if (error && questions.length === 0) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf8f4] p-6">
        <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow">
          <h1 className="text-2xl font-black text-[#972638]">
            NIHORA QUIZ
          </h1>
          <p className="mt-4 text-gray-600">{error}</p>
          <Link href="/" className="mt-6 inline-block font-bold text-[#972638]">
            Kembali ke Dashboard
          </Link>
        </div>
      </main>
    );
  }

  if (finished) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf8f4] p-6">
        <div className="w-full max-w-lg rounded-3xl bg-white p-9 text-center shadow-lg">
          <p className="text-sm font-bold tracking-widest text-[#a92335]">
            NIHORA JLPT N5
          </p>

          <h1 className="mt-4 text-3xl font-black">
            Ujian Selesai!
          </h1>

          <div className="mx-auto mt-8 flex h-36 w-36 items-center justify-center rounded-full bg-rose-50">
            <div>
              <p className="text-5xl font-black text-[#972638]">
                {Math.round((score / questions.length) * 100)}%
              </p>
              <p className="text-sm text-gray-500">Nilai kamu</p>
            </div>
          </div>

          <p className="mt-6 text-lg font-bold">
            {score} dari {questions.length} jawaban benar
          </p>

          {error && (
            <p className="mt-3 text-sm text-amber-700">{error}</p>
          )}

          <div className="mt-8 space-y-3">
            {questions.map((item, index) => (
              <div key={item.id} className="rounded-xl bg-[#faf8f4] p-4 text-left">
                <p className="font-bold">
                  {index + 1}. {item.question}
                </p>
                <p className="mt-2 text-sm text-gray-600">
                  Jawaban kamu: {answers[item.id] || "Tidak dijawab"}
                </p>
                <p className="text-sm font-bold text-green-700">
                  Jawaban benar: {item.correct_answer}
                </p>
                {item.explanation && (
                  <p className="mt-2 text-sm text-gray-500">
                    {item.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>

          <Link
            href="/"
            className="mt-8 block rounded-xl bg-[#972638] px-6 py-4 font-bold text-white"
          >
            Kembali ke Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf8f4] px-5 py-8 text-[#292522]">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="font-bold text-[#972638]">
          ← NIHORA
        </Link>

        <header className="mt-8 rounded-3xl bg-[#972638] p-7 text-white">
          <p className="text-sm tracking-widest text-rose-200">
            NIHORA LEARNING SYSTEM
          </p>
          <h1 className="mt-2 text-3xl font-black">
            JLPT N5 Quiz
          </h1>
          <div className="mt-6 flex justify-between">
            <span>Soal {current + 1} / {questions.length}</span>
            <span className="font-bold">{formatTime(seconds)}</span>
          </div>
        </header>

        <div className="mt-5 h-2 overflow-hidden rounded-full bg-gray-200">
          <div
            className="h-full bg-[#972638]"
            style={{
              width: `${((current + 1) / questions.length) * 100}%`,
            }}
          />
        </div>

        <section className="mt-7 rounded-3xl border border-[#eee7df] bg-white p-7 shadow-sm">
          <p className="text-sm font-bold text-[#a92335]">
            QUESTION {current + 1}
          </p>

          <h2 className="mt-5 text-2xl font-black leading-relaxed">
            {question.question}
          </h2>

          <div className="mt-7 space-y-3">
            {(
              [
                ["A", question.option_a],
                ["B", question.option_b],
                ["C", question.option_c],
                ["D", question.option_d],
              ] as const
            ).map(([key, value]) => (
              <button
                key={key}
                onClick={() =>
                  setAnswers((previous) => ({
                    ...previous,
                    [question.id]: key,
                  }))
                }
                className={`flex w-full items-center gap-4 rounded-xl border p-4 text-left transition ${
                  answers[question.id] === key
                    ? "border-[#972638] bg-rose-50"
                    : "border-gray-200 hover:bg-gray-50"
                }`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#972638] font-bold text-white">
                  {key}
                </span>
                <span className="font-semibold">{value}</span>
              </button>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap justify-between gap-3">
            <button
              disabled={current === 0}
              onClick={() => setCurrent((value) => value - 1)}
              className="rounded-xl border px-5 py-3 font-bold disabled:opacity-30"
            >
              Sebelumnya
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
                onClick={submitQuiz}
                disabled={saving}
                className="rounded-xl bg-[#972638] px-6 py-3 font-bold text-white disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : "Selesaikan Ujian"}
              </button>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
