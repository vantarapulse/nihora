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

export default function QuizPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(600);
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

    loadQuestions();
  }, []);

  const score = questions.reduce(
    (total, question) =>
      total + (answers[question.id] === question.correct_answer ? 1 : 0),
    0
  );

 
async function submitQuiz() {
  if (submitted.current || questions.length === 0) return;

  submitted.current = true;
  setSaving(true);
  setFinished(true);
  setError("");

  try {
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();

    if (sessionError) {
      throw sessionError;
    }

    const user = sessionData.session?.user;

    // Pengguna belum login: nilai tetap ditampilkan.
    if (!user) {
      setSaving(false);
      return;
    }

    // Pengguna login: simpan hasil ujian.
    const { error: saveError } = await supabase


.from("quiz_results")
.insert({
  user_id: user.id,
  jlpt_level: "N5",
  score,
  total_questions: questions.length,
  quiz_type: "practice",
});

          if (saveError) {
      setError("Nilai tampil, tetapi gagal disimpan: " + saveError.message);
    }
  } catch (err) {
    console.error("Quiz result error:", err);
    setError("Nilai ujian tampil, tetapi riwayat belum berhasil disimpan.");
  } finally {
    setSaving(false);
  }
}


  useEffect(() => {
    if (loading || finished || questions.length === 0) return;

    if (seconds === 0) {
      void submitQuiz();
      return;
    }

    const timer = setTimeout(() => {
      setSeconds((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [seconds, loading, finished, questions.length]);

  const formatTime = (value: number) => {
    const minutes = Math.floor(value / 60);
    const remaining = value % 60;

    return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
  };

  const question = questions[current];

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf8f4]">
        <p className="font-bold text-[#972638]">Memuat soal NIHORA...</p>
      </main>
    );
  }

  if (error && questions.length === 0) {
    return (
      <main className="min-h-screen bg-[#faf8f4] p-8 text-[#292522]">
        <div className="mx-auto max-w-2xl rounded-2xl bg-white p-7 shadow-sm">
          <h1 className="text-2xl font-black">Quiz NIHORA</h1>
          <p className="mt-4 text-red-600">{error}</p>
          <Link href="/" className="mt-6 inline-block font-bold text-[#972638]">
            ← Kembali ke Dashboard
          </Link>
        </div>
      </main>
    );
  }

  if (finished) {
    const percentage =
      questions.length > 0
        ? Math.round((score / questions.length) * 100)
        : 0;

    return (
      <main className="min-h-screen bg-[#faf8f4] px-5 py-8 text-[#292522]">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-3xl bg-white p-8 text-center shadow-sm">
            <p className="font-bold text-[#972638]">NIHORA JLPT N5</p>
            <h1 className="mt-3 text-3xl font-black">Ujian Selesai!</h1>
            <p className="mt-6 text-6xl font-black text-[#972638]">
              {percentage}%
            </p>
            <p className="mt-3 text-lg font-bold">
              Nilai: {score} dari {questions.length}
            </p>
            <p className="mt-2 text-sm text-gray-500">
              {percentage >= 80
                ? "Hebat! Terus pertahankan kemampuan bahasa Jepangmu."
                : "Terus berlatih. Kamu pasti bisa semakin baik!"}
            </p>

            {saving && (
              <p className="mt-4 text-sm text-gray-500">Menyimpan hasil ujian...</p>
            )}

            {error && (
              <p className="mt-4 text-sm text-red-600">{error}</p>
            )}

            <div className="mt-7 space-y-4 text-left">
              {questions.map((item, index) => {
                const correct = answers[item.id] === item.correct_answer;

                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-gray-200 p-4"
                  >
                    <p className="font-bold">
                      {index + 1}. {item.question}
                    </p>
                    <p className="mt-2 text-sm">
                      Jawaban kamu: {answers[item.id] || "Tidak dijawab"}
                    </p>
                    <p
                      className={`mt-1 text-sm font-bold ${
                        correct ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {correct ? "Benar" : `Jawaban benar: ${item.correct_answer}`}
                    </p>
                    {item.explanation && (
                      <p className="mt-2 text-sm text-gray-600">
                        {item.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

<div className="mt-8 flex flex-wrap justify-center gap-3">
  <button
    onClick={() => window.location.reload()}
    className="rounded-xl bg-[#972638] px-7 py-3 font-bold text-white"
  >
    Ulangi Ujian
  </button>

  <Link
    href="/"
    className="rounded-xl border border-[#972638] px-7 py-3 font-bold text-[#972638]"
  >
    Kembali ke Dashboard
  </Link>
</div>


                     </div>
        </div>
      </main>
    );
  }

  if (!question) return null;

  return (
    <main className="min-h-screen bg-[#faf8f4] px-5 py-8 text-[#292522]">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="font-bold text-[#972638]">
          ← Kembali ke Dashboard
        </Link>

        <div className="mt-7 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-[#972638]">NIHORA QUIZ</p>
            <h1 className="mt-1 text-2xl font-black">JLPT N5</h1>
          </div>
          <div className="rounded-xl bg-white px-5 py-3 text-center shadow-sm">
            <p className="text-xs font-bold text-gray-500">WAKTU</p>
            <p className="text-xl font-black text-[#972638]">
              {formatTime(seconds)}
            </p>
          </div>
        </div>

        <div className="mt-6 h-2 overflow-hidden rounded-full bg-gray-200">
          <div
            className="h-full rounded-full bg-[#972638] transition-all"
            style={{
              width: `${((current + 1) / questions.length) * 100}%`,
            }}
          />
        </div>

        <div className="mt-3 flex justify-between text-sm text-gray-500">
          <span>Soal {current + 1} dari {questions.length}</span>
          <span>{Object.keys(answers).length} dijawab</span>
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
                onClick={() => void submitQuiz()}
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
