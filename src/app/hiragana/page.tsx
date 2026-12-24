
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

export default function HiraganaPage() {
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
    async function loadCharacters() {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("hiragana")
        .select("*")
        .order("id", { ascending: true });

      if (error) {
        setError(error.message);
      } else {
        setCharacters(data || []);
      }

      setLoading(false);
    }

    loadCharacters();
  }, []);

  const id = language === "id";
  const current = characters[index];
  const questionIndex = questions[position];
  const question =
    questionIndex !== undefined ? characters[questionIndex] : null;

  const percentage = Math.round((score / questions.length) * 100);

  function speak(character: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(character);
    utterance.lang = "ja-JP";
    utterance.rate = 0.75;

    window.speechSynthesis.speak(utterance);
  }
async function nextCharacter() {
  if (!current) return;

  const result = await recordLessonProgress(
    "hiragana",
    String(current.id)
  );

  if (!result.success) {
    const { data } = await supabase.auth.getSession();

    if (!data.session) {
      alert(
        id
          ? "Login terlebih dahulu agar progres belajarmu tersimpan."
          : "Please login to save your learning progress."
      );
    } else {
      alert(
        id
          ? "Progres gagal disimpan. Silakan coba lagi."
          : "Failed to save progress. Please try again."
      );
    }
  }

  if (index < characters.length - 1) {
    setIndex(index + 1);
  } else {
    alert(
      id
        ? "Selamat! Kamu telah menyelesaikan semua karakter Hiragana."
        : "Congratulations! You have completed all Hiragana characters."
    );
  }
}


  function startQuiz() {
    if (characters.length < 4) return;

    const selected = shuffle(
      Array.from({ length: characters.length }, (_, i) => i)
    ).slice(0, Math.min(10, characters.length));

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

  function restartLearning() {
    setMode("learn");
    setIndex(0);
    setFinished(false);
  }

  return (
    <main className="min-h-screen bg-[#faf8f4] px-5 py-8 text-[#292522]">
      <div className="mx-auto max-w-5xl">

        <header className="flex items-center justify-between">
          <Link href="/" className="text-2xl font-black text-[#a92335]">
            NIHORA.
          </Link>

          <button
            onClick={() => setLanguage(id ? "en" : "id")}
            className="rounded-full border bg-white px-4 py-2 text-sm font-semibold"
          >
            {id ? "ID | EN" : "EN | ID"}
          </button>
        </header>

        <section className="mt-10">
          <Link href="/" className="text-sm text-gray-500 hover:text-[#a92335]">
           ← {id ? "Kembali ke Beranda" : "Back to Home"}
          </Link>

          <h1 className="mt-5 text-4xl font-black">
            {id ? "Belajar Hiragana" : "Learn Hiragana"}
          </h1>

          <p className="mt-2 text-gray-600">
            {id
              ? "Kenali karakter dasar bahasa Jepang."
              : "Learn the basic Japanese characters."}
          </p>
        </section>

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            onClick={() => setMode("learn")}
            className={`rounded-full px-6 py-3 font-bold ${
              mode === "learn"
                ? "bg-[#a92335] text-white"
                : "border bg-white"
            }`}
          >
            {id ? "Belajar" : "Learn"}
          </button>

          <button
            onClick={startQuiz}
            disabled={characters.length < 4}
            className={`rounded-full px-6 py-3 font-bold ${
              mode === "quiz"
                ? "bg-[#a92335] text-white"
                : "border bg-white"
            }`}
          >
            {id ? "Mulai Kuis" : "Start Quiz"}
          </button>
        </div>

        {loading && (
          <p className="mt-10 text-center">
            {id ? "Memuat data..." : "Loading data..."}
          </p>
        )}

        {error && (
          <div className="mt-8 rounded-xl bg-red-100 p-5 text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && characters.length === 0 && (
          <p className="mt-8 rounded-xl bg-white p-6">
            {id ? "Belum ada data Hiragana di Supabase." : "No Hiragana data found."}
          </p>
        )}

        
{!loading && !error && characters.length > 0 && mode === "learn" && current && (
  <section className="mt-8 rounded-3xl border bg-white p-8 text-center shadow-sm">

    <p className="text-sm font-semibold text-gray-500">
      {id ? "Karakter" : "Character"} {index + 1} / {characters.length}
    </p>

    <div className="my-8 text-8xl font-black text-[#a92335]">
      {current.character}
    </div>

    <h2 className="text-3xl font-bold">
      {current.romaji}
    </h2>

    {current.example && (
      <p className="mt-3 text-gray-500">
        {current.example}
      </p>
    )}

    <button
      onClick={() => speak(current.character)}
      className="mt-6 rounded-full bg-[#f8e9e9] px-6 py-3 font-bold text-[#a92335]"
    >
      🔊 {id ? "Dengarkan" : "Listen"}
    </button>

    <div className="mt-10 flex justify-between gap-3">



<button
  onClick={nextCharacter}


        className="rounded-xl bg-[#a92335] px-5 py-3 font-bold text-white disabled:opacity-30"
      >

{index === characters.length - 1
  ? (id ? "Selesai ✓" : "Finish ✓")
  : (id ? "Berikutnya →" : "Next →")}

              </button>

    </div>

  </section>
)}


{!loading && !error && mode === "quiz" && !finished && question && (
  <section className="mt-8 rounded-3xl border bg-white p-8 text-center shadow-sm">
    <p className="text-sm font-semibold text-gray-500">
      {id ? "Pertanyaan" : "Question"} {position + 1} / {questions.length}
    </p>

    <div className="my-8 text-8xl font-black text-[#a92335]">
      {question.character}
    </div>

    <p className="mb-5 text-gray-600">
      {id ? "Apa romaji karakter ini?" : "What is the romaji of this character?"}
    </p>

    <div className="grid grid-cols-2 gap-3">
      {options.map((option) => (
        <button
          key={option}
          onClick={() => !answered && setAnswer(option)}
          disabled={answered}
          className={`rounded-xl border p-4 text-xl font-bold ${
            answer === option
              ? "border-[#a92335] bg-[#f8e9e9] text-[#a92335]"
              : "bg-white"
          }`}
        >
          {option}
        </button>
      ))}
    </div>

    {!answered ? (
      <button
        onClick={checkAnswer}
        disabled={!answer}
        className="mt-8 w-full rounded-xl bg-[#a92335] p-4 font-bold text-white disabled:opacity-30"
      >
        {id ? "Periksa Jawaban" : "Check Answer"}
      </button>
    ) : (
      <>
        <p className="mt-6 text-lg font-bold">
          {answer === question.romaji
            ? (id ? "Benar! 🎉" : "Correct! 🎉")
            : (id
                ? `Kurang tepat. Jawaban: ${question.romaji}`
                : `Incorrect. Answer: ${question.romaji}`)}
        </p>

        <button
          onClick={nextQuestion}
          className="mt-5 w-full rounded-xl bg-[#a92335] p-4 font-bold text-white"
        >
          {position === questions.length - 1
            ? (id ? "Lihat Hasil" : "See Results")
            : (id ? "Pertanyaan Berikutnya" : "Next Question")}
        </button>
      </>
    )}
  </section>
)}

{!loading && !error && mode === "quiz" && finished && (
  <section className="mt-8 rounded-3xl border bg-white p-8 text-center shadow-sm">
    <h2 className="text-3xl font-black">
      {id ? "Kuis Selesai!" : "Quiz Completed!"}
    </h2>

    <div className="my-8">
      <p className="text-7xl font-black text-[#a92335]">
        {score}/{questions.length}
      </p>

      <p className="mt-3 text-xl font-bold">
        {percentage}%
      </p>

      <p className="mt-2 text-gray-500">
        {id ? "Nilai kamu" : "Your score"}
      </p>
    </div>

    <p className="mb-8 text-gray-600">
      {percentage >= 80
        ? (id ? "Hebat! Kamu menguasai Hiragana! 🎉" : "Excellent! You mastered Hiragana! 🎉")
        : percentage >= 60
        ? (id ? "Bagus! Terus tingkatkan kemampuanmu." : "Good job! Keep improving.")
        : (id ? "Tetap semangat! Ayo belajar lagi." : "Keep going! Practice again.")}
    </p>

    <button
      onClick={startQuiz}
      className="w-full rounded-xl bg-[#a92335] p-4 font-bold text-white"
    >
      {id ? "Ulangi Kuis" : "Retry Quiz"}
    </button>

    <button
      onClick={restartLearning}
      className="mt-3 w-full rounded-xl border p-4 font-bold"
    >
      {id ? "Kembali Belajar" : "Back to Learning"}
    </button>
  </section>
)}

            

      </div>
    </main>
  );
}


