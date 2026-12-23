"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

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
    questionIndex !== undefined ? characters[questionIndex] : null;

  const percentage = questions.length
    ? Math.round((score / questions.length) * 100)
    : 0;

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
      Array.from({ length: characters.length }, (_, i) => i)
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

  return (
    <main className="min-h-screen bg-[#faf7f5] px-4 py-6 text-gray-800 md:px-8">
      <div className="mx-auto max-w-5xl">

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="text-2xl font-black tracking-wider text-[#972638]"
            >
              NIHORA
            </Link>
            <p className="mt-1 text-sm text-gray-500">
              Japanese Learning Platform
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setLanguage("id")}
              className={`rounded-lg px-4 py-2 text-sm font-bold ${
                id
                  ? "bg-[#972638] text-white"
                  : "bg-white text-gray-600"
              }`}
            >
              ID
            </button>

            <button
              onClick={() => setLanguage("en")}
              className={`rounded-lg px-4 py-2 text-sm font-bold ${
                !id
                  ? "bg-[#972638] text-white"
                  : "bg-white text-gray-600"
              }`}
            >
              EN
            </button>
          </div>
        </header>

        <section className="mb-8">
          <Link
            href="/"
            className="text-sm font-semibold text-[#972638]"
          >
            ← {id ? "Kembali ke Dashboard" : "Back to Dashboard"}
          </Link>

          <h1 className="mt-5 text-3xl font-black md:text-4xl">
            Katakana
          </h1>

          <p className="mt-2 text-gray-500">
            {id
              ? "Pelajari huruf Jepang Katakana dengan mudah dan interaktif."
              : "Learn Japanese Katakana characters easily and interactively."}
          </p>
        </section>

        <div className="mb-6 flex flex-wrap gap-3">
          <button
            onClick={() => {
              setMode("learn");
              setFinished(false);
              setError("");
            }}
            className={`rounded-xl px-6 py-3 font-bold ${
              mode === "learn"
                ? "bg-[#972638] text-white"
                : "border border-gray-200 bg-white text-gray-600"
            }`}
          >
            {id ? "Belajar" : "Learn"}
          </button>

          <button
            onClick={startQuiz}
            className={`rounded-xl px-6 py-3 font-bold ${
              mode === "quiz"
                ? "bg-[#972638] text-white"
                : "border border-gray-200 bg-white text-gray-600"
            }`}
          >
            {id ? "Mulai Kuis" : "Start Quiz"}
          </button>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <section className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm md:p-8">

          {loading ? (
            <div className="py-16 text-center">
              <div className="text-lg font-bold text-[#972638]">
                {id ? "Memuat Katakana..." : "Loading Katakana..."}
              </div>
            </div>
          ) : characters.length === 0 ? (
            <div className="py-16 text-center">
              <h2 className="text-xl font-bold">
                {id
                  ? "Data Katakana belum tersedia"
                  : "No Katakana data available"}
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                {id
                  ? "Periksa tabel katakana di Supabase."
                  : "Please check the katakana table in Supabase."}
              </p>
            </div>
          ) : mode === "learn" ? (

            <div>
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-xl font-black">
                  {id ? "Belajar Katakana" : "Learn Katakana"}
                </h2>

                <span className="rounded-full bg-[#f9edef] px-4 py-2 text-sm font-bold text-[#972638]">
                  {index + 1}/{characters.length}
                </span>
              </div>

              <div className="rounded-3xl bg-[#faf7f5] px-4 py-12 text-center">
                <div className="text-8xl font-black text-[#972638] md:text-9xl">
                  {current?.character}
                </div>

                <div className="mt-5 text-3xl font-bold">
                  {current?.romaji}
                </div>

                {current?.example && (
                  <p className="mt-4 text-sm text-gray-500">
                    {current.example}
                  </p>
                )}

                <button
                  onClick={() => speak(current.character)}
                  className="mt-6 rounded-xl bg-[#972638] px-6 py-3 font-bold text-white hover:bg-[#7e1d2d]"
                >
                  🔊 {id ? "Dengarkan Pelafalan" : "Listen"}
                </button>
              </div>

              <div className="mt-7 flex items-center justify-between gap-3">
                <button
                  onClick={() =>
                    setIndex((previous) => Math.max(0, previous - 1))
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

          ) : (

            <div>
              {!finished ? (
                <>
                  <div className="mb-6 flex items-center justify-between gap-3">
                    <h2 className="text-xl font-black">
                      {id ? "Kuis Katakana" : "Katakana Quiz"}
                    </h2>

                    <span className="rounded-full bg-[#f9edef] px-4 py-2 text-sm font-bold text-[#972638]">
                      {position + 1}/{questions.length}
                    </span>
                  </div>

                  <div className="mb-8 h-2 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-[#972638] transition-all"
                      style={{
                        width: `${
                          ((position + (answered ? 1 : 0)) /
                            questions.length) *
                          100
                        }%`,
                      }}
                    />
                  </div>

                  {question && (
                    <>
                      <div className="rounded-3xl bg-[#faf7f5] py-10 text-center">
                        <p className="text-sm font-semibold text-gray-500">
                          {id
                            ? "Apa romaji dari huruf berikut?"
                            : "What is the romaji of this character?"}
                        </p>

                        <div className="mt-5 text-8xl font-black text-[#972638]">
                          {question.character}
                        </div>

                        <button
                          onClick={() => speak(question.character)}
                          className="mt-4 text-sm font-semibold text-[#972638]"
                        >
                          🔊 {id ? "Dengarkan" : "Listen"}
                        </button>
                      </div>

                      <div className="mt-7 grid grid-cols-2 gap-3">
                        {options.map((option) => {
                          const isCorrect =
                            option === question.romaji;
                          const isSelected = answer === option;

                          let style =
                            "border-gray-200 bg-white text-gray-700";

                          if (answered && isCorrect) {
                            style =
                              "border-green-500 bg-green-50 text-green-700";
                          } else if (
                            answered &&
                            isSelected &&
                            !isCorrect
                          ) {
                            style =
                              "border-red-500 bg-red-50 text-red-700";
                          } else if (isSelected) {
                            style =
                              "border-[#972638] bg-[#f9edef] text-[#972638]";
                          }

                          return (
                            <button
                              key={option}
                              onClick={() => {
                                if (!answered) setAnswer(option);
                              }}
                              disabled={answered}
                              className={`rounded-2xl border-2 p-5 text-xl font-black transition ${style}`}
                            >
                              {option}
                              {answered && isCorrect && " ✓"}
                              {answered &&
                                isSelected &&
                                !isCorrect &&
                                " ✕"}
                            </button>
                          );
                        })}
                      </div>

                      {answered && (
                        <div className="mt-5 rounded-xl bg-gray-50 p-4 text-center font-semibold">
                          {answer === question.romaji ? (
                            <span className="text-green-700">
                              {id ? "Benar! Hebat!" : "Correct! Great job!"}
                            </span>
                          ) : (
                            <span className="text-red-600">
                              {id
                                ? `Jawaban benar: ${question.romaji}`
                                : `Correct answer: ${question.romaji}`}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-7 text-center">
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
                            {position === questions.length - 1
                              ? id
                                ? "Lihat Hasil"
                                : "See Result"
                              : id
                                ? "Soal Berikutnya"
                                : "Next Question"}
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </>
              ) : (
                <div className="py-12 text-center">
                  <div className="text-5xl">🎉</div>

                  <h2 className="mt-5 text-3xl font-black">
                    {id ? "Kuis Selesai!" : "Quiz Completed!"}
                  </h2>

                  <div className="mt-6 text-6xl font-black text-[#972638]">
                    {score}/{questions.length}
                  </div>

                  <p className="mt-3 text-gray-500">
                    {id ? "Nilai kamu" : "Your score"}: {percentage}%
                  </p>

                  <p className="mt-4 font-semibold">
                    {score / questions.length >= 0.8
                      ? id
                        ? "Hebat! Pemahaman Katakana kamu sangat baik."
                        : "Excellent! You know Katakana very well."
                      : score / questions.length >= 0.6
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
                    onClick={() => {
                      setMode("learn");
                      setFinished(false);
                    }}
                    className="ml-3 mt-8 rounded-xl border border-gray-200 px-7 py-3 font-bold"
                  >
                    {id ? "Belajar Lagi" : "Learn Again"}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        <footer className="mt-10 text-center text-sm text-gray-400">
          NIHORA. © 2026
        </footer>
      </div>
    </main>
  );
}
