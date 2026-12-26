
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { recordLessonProgress } from "@/lib/progress";

type Character = {
  id: number;
  character: string;
  romaji: string;
  example: string | null;
};

function shuffle<T,>(items: T[]): T[] {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

function makeOptions(
  characters: Character[],
  questionIndex: number
): string[] {
  const correct = characters[questionIndex].romaji;

  const wrong = shuffle(
    characters
      .filter((_, index) => index !== questionIndex)
      .map((item) => item.romaji)
  ).slice(0, 3);

  return shuffle([correct, ...wrong]);
}

export default function KatakanaPage() {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [mode, setMode] = useState<"learn" | "quiz">("learn");
  const [index, setIndex] = useState(0);
  const [language, setLanguage] = useState<"id" | "en">("id");

  const [questions, setQuestions] = useState<number[]>([]);
  const [position, setPosition] = useState(0);
  const [options, setOptions] = useState<string[]>([]);
  const [answer, setAnswer] = useState("");
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [savingProgress, setSavingProgress] = useState(false);
  const [learnedIds, setLearnedIds] = useState<number[]>([]);

  useEffect(() => {
    async function fetchCharacters() {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("katakana")
        .select("*")
        .order("id", { ascending: true });

      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }

      setCharacters(data || []);
      setLoading(false);
    }

    fetchCharacters();
  }, []);

  const id = language === "id";
  const current = characters[index];
  const questionIndex = questions[position];

  const question =
    questionIndex !== undefined
      ? characters[questionIndex]
      : null;

  async function markCurrentLearned() {
    if (!current || savingProgress || learnedIds.includes(current.id)) return;

    setSavingProgress(true);

    try {
      const result = await recordLessonProgress(
        "katakana",
        String(current.id)
      );

      if (!result.success) {
        const { data } = await supabase.auth.getSession();

        alert(
          !data.session
            ? id
              ? "Login terlebih dahulu agar progres Katakana tersimpan."
              : "Please login to save your Katakana progress."
            : id
              ? "Progres gagal disimpan. Silakan coba lagi."
              : "Failed to save progress. Please try again."
        );
        return;
      }

      setLearnedIds((previous) =>
        previous.includes(current.id)
          ? previous
          : [...previous, current.id]
      );
    } catch {
      alert(
        id
          ? "Terjadi kesalahan saat menyimpan progres Katakana."
          : "An error occurred while saving Katakana progress."
      );
    } finally {
      setSavingProgress(false);
    }
  }

  function speak(character: string) {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window)
    ) {
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(character);
    utterance.lang = "ja-JP";
    utterance.rate = 0.75;

    window.speechSynthesis.speak(utterance);
  }

  function startQuiz() {
    if (characters.length < 4) {
      setError(
        id
          ? "Minimal 4 karakter diperlukan untuk memulai kuis."
          : "At least 4 characters are required to start the quiz."
      );
      return;
    }

    setError("");

    const selected = shuffle(
      Array.from(
        { length: characters.length },
        (_, i) => i
      )
    ).slice(0, 10);

    setQuestions(selected);
    setPosition(0);
    setOptions(makeOptions(characters, selected[0]));
    setAnswer("");
    setAnswered(false);
    setScore(0);
    setFinished(false);
    setMode("quiz");
  }

  function checkAnswer() {
    if (!answer || answered || !question) return;

    setAnswered(true);

    if (answer === question.romaji) {
      setScore((previous) => previous + 1);
    }
  }

  function nextQuestion() {
    if (!answered) return;

    if (position === questions.length - 1) {
      setFinished(true);
      return;
    }

    const next = position + 1;

    setPosition(next);
    setOptions(makeOptions(characters, questions[next]));
    setAnswer("");
    setAnswered(false);
  }

  function backToLearn() {
    setMode("learn");
    setFinished(false);
    setAnswer("");
    setAnswered(false);
  }

  const totalQuestions = questions.length;
  const percentage =
    totalQuestions > 0
      ? Math.round((score / totalQuestions) * 100)
      : 0;

  return (
    <main className="min-h-screen bg-[#faf7f5] px-4 py-6 text-gray-900 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-5xl">

        {/* HEADER */}

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="text-sm font-semibold text-[#972638] hover:underline"
            >
              ← NIHORA Dashboard
            </Link>

            <h1 className="mt-3 text-3xl font-black text-[#972638] sm:text-4xl">
              Katakana
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              {id
                ? "Pelajari huruf Jepang dengan cara yang menyenangkan."
                : "Learn Japanese characters in a fun way."}
            </p>
          </div>

          <div className="flex rounded-xl border border-gray-200 bg-white p-1">
            <button
              onClick={() => setLanguage("id")}
              className={`rounded-lg px-4 py-2 text-sm font-bold ${
                id
                  ? "bg-[#972638] text-white"
                  : "text-gray-500"
              }`}
            >
              ID
            </button>

            <button
              onClick={() => setLanguage("en")}
              className={`rounded-lg px-4 py-2 text-sm font-bold ${
                !id
                  ? "bg-[#972638] text-white"
                  : "text-gray-500"
              }`}
            >
              EN
            </button>
          </div>
        </header>

        {/* MODE NAVIGATION */}

        <div className="mb-6 flex gap-3">
          <button
            onClick={backToLearn}
            className={`flex-1 rounded-xl px-4 py-3 font-bold transition ${
              mode === "learn"
                ? "bg-[#972638] text-white shadow-md"
                : "border border-gray-200 bg-white text-gray-600"
            }`}
          >
            {id ? "Belajar" : "Learn"}
          </button>

          <button
            onClick={startQuiz}
            className={`flex-1 rounded-xl px-4 py-3 font-bold transition ${
              mode === "quiz"
                ? "bg-[#972638] text-white shadow-md"
                : "border border-gray-200 bg-white text-gray-600"
            }`}
          >
            {id ? "Kuis" : "Quiz"}
          </button>
        </div>

        {/* LOADING */}

        {loading && (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
            <div className="text-4xl">🇯🇵</div>
            <p className="mt-4 font-semibold text-gray-500">
              {id ? "Memuat data Katakana..." : "Loading Katakana..."}
            </p>
          </div>
        )}

        {/* ERROR */}

        {!loading && error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* EMPTY DATA */}

        {!loading && characters.length === 0 && (
          <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
            <div className="text-5xl">あ</div>
            <p className="mt-4 font-bold">
              {id
                ? "Belum ada data Katakana di Supabase."
                : "No Katakana data found in Supabase."}
            </p>
          </div>
        )}

        {/* LEARN MODE */}

        {!loading &&
          characters.length > 0 &&
          mode === "learn" && (
            <section className="space-y-6">

              <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
                <div className="mb-6 flex items-center justify-between">
                  <span className="text-sm font-bold text-gray-500">
                    {id ? "Karakter" : "Character"} {index + 1} / {characters.length}
                  </span>

                  <span className="rounded-full bg-[#fff0f0] px-4 py-2 text-xs font-bold text-[#972638]">
                    KATAKANA
                  </span>
                </div>

                <div className="rounded-2xl bg-[#fff5f5] px-4 py-12 text-center">
                  <div className="text-8xl font-black text-[#972638] sm:text-9xl">
                    {current?.character}
                  </div>

                  <div className="mt-5 text-3xl font-black">
                    {current?.romaji}
                  </div>

                  {current?.example && (
                    <p className="mt-3 text-sm text-gray-500">
                      {id ? "Contoh:" : "Example:"} {current.example}
                    </p>
                  )}

                  <button
                    onClick={() =>
                      current && speak(current.character)
                    }
                    className="mt-6 rounded-xl bg-[#972638] px-6 py-3 font-bold text-white hover:bg-[#7d1e2e]"
                  >
                    🔊 {id ? "Dengarkan Pengucapan" : "Listen to Pronunciation"}
                  </button>
                </div>

                <button
                  onClick={markCurrentLearned}
                  disabled={savingProgress || !current || learnedIds.includes(current.id)}
                  className={`mt-5 w-full rounded-xl px-5 py-3 font-bold transition disabled:opacity-60 ${
                    current && learnedIds.includes(current.id)
                      ? "bg-green-100 text-green-700"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {savingProgress
                    ? id ? "Menyimpan..." : "Saving..."
                    : current && learnedIds.includes(current.id)
                      ? id ? "Sudah Dipelajari ✓" : "Learned ✓"
                      : id ? "Tandai Sudah Dipelajari" : "Mark as Learned"}
                </button>

                <div className="mt-6 flex items-center justify-between gap-3">
                  <button
                    onClick={() =>
                      setIndex((previous) =>
                        Math.max(0, previous - 1)
                      )
                    }
                    disabled={index === 0}
                    className="rounded-xl border border-gray-200 px-5 py-3 font-bold disabled:opacity-30"
                  >
                    ← {id ? "Sebelumnya" : "Previous"}
                  </button>

                  <button
                    onClick={() =>
                      setIndex((previous) =>
                        Math.min(characters.length - 1, previous + 1)
                      )
                    }
                    disabled={index === characters.length - 1}
                    className="rounded-xl bg-[#972638] px-5 py-3 font-bold text-white disabled:opacity-30"
                  >
                    {id ? "Berikutnya" : "Next"} →
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <h2 className="mb-5 text-lg font-black">
                  {id ? "Semua Karakter Katakana" : "All Katakana Characters"}
                </h2>

                <div className="grid grid-cols-4 gap-3 sm:grid-cols-6 md:grid-cols-8">
                  {characters.map((item, i) => (
                    <button
                      key={item.id}
                      onClick={() => setIndex(i)}
                      className={`rounded-xl border p-3 text-center transition ${
                        index === i
                          ? "border-[#972638] bg-[#fff0f0]"
                          : "border-gray-100 bg-gray-50 hover:border-[#972638]"
                      }`}
                    >
                      <div className="text-3xl font-black text-[#972638]">
                        {item.character}
                      </div>
                      <div className="mt-1 text-xs font-semibold text-gray-500">
                        {item.romaji}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={startQuiz}
                className="w-full rounded-xl bg-[#972638] px-6 py-4 font-bold text-white shadow-md hover:bg-[#7d1e2e]"
              >
                {id ? "Mulai Kuis Katakana →" : "Start Katakana Quiz →"}
              </button>
            </section>
          )}

        {/* QUIZ MODE */}

        {!loading &&
          characters.length > 0 &&
          mode === "quiz" && (
            <section className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">

              {!finished && question && (
                <>
                  <div className="mb-6 flex items-center justify-between">
                    <span className="font-bold">
                      {id ? "Pertanyaan" : "Question"} {position + 1}/{totalQuestions}
                    </span>

                    <span className="font-bold text-[#972638]">
                      {score} {id ? "Benar" : "Correct"}
                    </span>
                  </div>

                  <div className="mb-6 h-2 overflow-hidden rounded-full bg-gray-200">
                    <div
                      className="h-full rounded-full bg-[#972638] transition-all"
                      style={{
                        width: `${((position + (answered ? 1 : 0)) / totalQuestions) * 100}%`,
                      }}
                    />
                  </div>

                  <div className="rounded-2xl bg-[#fff5f5] p-8 text-center">
                    <p className="mb-4 text-sm text-gray-500">
                      {id
                        ? "Pilih romaji yang benar"
                        : "Choose the correct romaji"}
                    </p>

                    <div className="text-7xl font-black text-[#972638]">
                      {question.character}
                    </div>

                    <button
                      onClick={() => speak(question.character)}
                      className="mt-4 rounded-xl bg-white px-5 py-2 font-bold text-[#972638]"
                    >
                      🔊 {id ? "Dengarkan" : "Listen"}
                    </button>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-3">
                    {options.map((option) => {
                      const isCorrect = option === question.romaji;
                      const isSelected = answer === option;

                      let style = "border-gray-200 bg-white";

                      if (answered && isCorrect) {
                        style = "border-green-500 bg-green-50 text-green-700";
                      } else if (answered && isSelected && !isCorrect) {
                        style = "border-red-500 bg-red-50 text-red-700";
                      } else if (!answered && isSelected) {
                        style = "border-[#972638] bg-[#fff0f0] text-[#972638]";
                      }

                      return (
                        <button
                          key={option}
                          onClick={() =>
                            !answered && setAnswer(option)
                          }
                          disabled={answered}
                          className={`rounded-xl border-2 p-4 font-bold transition ${style}`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>

                  {answered && (
                    <p className={`mt-5 text-center font-bold ${
                      answer === question.romaji
                        ? "text-green-600"
                        : "text-red-600"
                    }`}>
                      {answer === question.romaji
                        ? id ? "Benar! Bagus sekali!" : "Correct! Excellent!"
                        : id
                          ? `Belum tepat. Jawaban benar: ${question.romaji}`
                          : `Not quite. Correct answer: ${question.romaji}`}
                    </p>
                  )}

                  <div className="mt-6 text-center">
                    {!answered ? (
                      <button
                        onClick={checkAnswer}
                        disabled={!answer}
                        className="rounded-xl bg-[#972638] px-8 py-3 font-bold text-white disabled:opacity-40"
                      >
                        {id ? "Periksa Jawaban" : "Check Answer"}
                      </button>
                    ) : (
                      <button
                        onClick={nextQuestion}
                        className="rounded-xl bg-[#972638] px-8 py-3 font-bold text-white"
                      >
                        {position === totalQuestions - 1
                          ? id ? "Lihat Hasil" : "See Result"
                          : id ? "Soal Berikutnya" : "Next Question"}
                      </button>
                    )}
                  </div>
                </>
              )}

              {/* QUIZ RESULT */}

              {finished && (
                <div className="py-12 text-center">
                  <div className="text-5xl">🏆</div>

                  <h2 className="mt-5 text-3xl font-black">
                    {id ? "Kuis Selesai!" : "Quiz Completed!"}
                  </h2>

                  <div className="mt-6 text-6xl font-black text-[#972638]">
                    {score}/{totalQuestions}
                  </div>

                  <p className="mt-3 text-gray-500">
                    {id ? "Nilai kamu" : "Your score"}: {percentage}%
                  </p>

                  <p className="mt-4 font-semibold">
                    {score >= 8
                      ? id
                        ? "Hebat! Pemahaman Katakana kamu sangat baik."
                        : "Excellent! You know Katakana very well."
                      : score >= 6
                        ? id
                          ? "Bagus! Terus berlatih agar semakin lancar."
                          : "Good job! Keep practicing."
                        : id
                          ? "Jangan menyerah. Ayo belajar lagi!"
                          : "Keep going. Practice makes progress!"}
                  </p>

                  <button
                    onClick={startQuiz}
                    className="mt-8 rounded-xl bg-[#972638] px-7 py-3 font-bold text-white"
                  >
                    {id ? "Ulangi Kuis" : "Try Again"}
                  </button>

                  <button
                    onClick={backToLearn}
                    className="ml-3 mt-8 rounded-xl border border-gray-200 px-7 py-3 font-bold"
                  >
                    {id ? "Kembali Belajar" : "Back to Learning"}
                  </button>
                </div>
              )}
            </section>
          )}

        <footer className="mt-10 text-center text-sm text-gray-400">
          NIHORA. © 2026
        </footer>

      </div>
    </main>
  );
}
