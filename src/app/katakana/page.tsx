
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
  function startQuiz() {
    if (characters.length < 4) {
      setError("Minimal 4 karakter diperlukan untuk memulai kuis.");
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

  const percentage = score * 10;
 
  
                        onClick={checkAnswer}
                        disabled={!answer}
                        className="rounded-xl bg-[#972638] px-6 py-3 font-bold text-white disabled:opacity-40"
                      >
                        {id ? "Periksa Jawaban" : "Check Answer"}
                      </button>
                    ) : (
                      <button
                        onClick={nextQuestion}
                        className="rounded-xl bg-[#972638] px-6 py-3 font-bold text-white"
                      >
                        {position === 9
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

              {finished && (
                <div className="py-12 text-center">
                  <h2 className="text-3xl font-black">
                    {id ? "Kuis Selesai!" : "Quiz Completed!"}
                  </h2>

                  <div className="mt-6 text-6xl font-black text-[#972638]">
                    {score}/10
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
                </div>
              )}
            </>
          )}
        </div>

        <footer className="mt-10 text-center text-sm text-gray-400">
          NIHORA. © 2026
        </footer>
      </div>
    </main>
  );
}
