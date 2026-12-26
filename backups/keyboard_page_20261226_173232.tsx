
"use client";

import { useState } from "react";
import type { ChangeEvent } from "react";

type Script = "hiragana" | "katakana";

const questions = [
  { id: "Selamat pagi", en: "Good morning", answer: "おはよう" },
  { id: "Terima kasih", en: "Thank you", answer: "ありがとう" },
  { id: "Selamat malam", en: "Good evening", answer: "こんばんは" },
  { id: "Air", en: "Water", answer: "みず" },
  { id: "Kucing", en: "Cat", answer: "ねこ" },
  { id: "Buku", en: "Book", answer: "ほん" },
];

const hiraganaRows = [
  ["あ", "い", "う", "え", "お"],
  ["か", "き", "く", "け", "こ"],
  ["さ", "し", "す", "せ", "そ"],
  ["た", "ち", "つ", "て", "と"],
  ["な", "に", "ぬ", "ね", "の"],
  ["は", "ひ", "ふ", "へ", "ほ"],
  ["ま", "み", "む", "め", "も"],
  ["や", "ゆ", "よ"],
  ["ら", "り", "る", "れ", "ろ"],
  ["わ", "を", "ん"],
];

const smallKana = [
  "ぁ", "ぃ", "ぅ", "ぇ", "ぉ",
  "ゃ", "ゅ", "ょ", "っ",
];

const romajiMap: Record<string, string> = {
  kya: "きゃ", kyu: "きゅ", kyo: "きょ",
  sha: "しゃ", shu: "しゅ", sho: "しょ",
  cha: "ちゃ", chu: "ちゅ", cho: "ちょ",
  nya: "にゃ", nyu: "にゅ", nyo: "にょ",
  hya: "ひゃ", hyu: "ひゅ", hyo: "ひょ",
  mya: "みゃ", myu: "みゅ", myo: "みょ",
  rya: "りゃ", ryu: "りゅ", ryo: "りょ",
  gya: "ぎゃ", gyu: "ぎゅ", gyo: "ぎょ",
  ja: "じゃ", ju: "じゅ", jo: "じょ",
  bya: "びゃ", byu: "びゅ", byo: "びょ",
  pya: "ぴゃ", pyu: "ぴゅ", pyo: "ぴょ",

  shi: "し", chi: "ち", tsu: "つ", fu: "ふ",
  ji: "じ", dzu: "づ",

  ka: "か", ki: "き", ku: "く", ke: "け", ko: "こ",
  sa: "さ", si: "し", su: "す", se: "せ", so: "そ",
  ta: "た", ti: "ち", tu: "つ", te: "て", to: "と",
  na: "な", ni: "に", nu: "ぬ", ne: "ね", no: "の",
  ha: "は", hi: "ひ", hu: "ふ", he: "へ", ho: "ほ",
  ma: "ま", mi: "み", mu: "む", me: "め", mo: "も",
  ya: "や", yu: "ゆ", yo: "よ",
  ra: "ら", ri: "り", ru: "る", re: "れ", ro: "ろ",
  wa: "わ", wo: "を",

  ga: "が", gi: "ぎ", gu: "ぐ", ge: "げ", go: "ご",
  za: "ざ", zi: "じ", zu: "ず", ze: "ぜ", zo: "ぞ",
  da: "だ", di: "ぢ", du: "づ", de: "で", do: "ど",
  ba: "ば", bi: "び", bu: "ぶ", be: "べ", bo: "ぼ",
  pa: "ぱ", pi: "ぴ", pu: "ぷ", pe: "ぺ", po: "ぽ",

  a: "あ", i: "い", u: "う", e: "え", o: "お",
};

const voicedKana: Record<string, string> = {
  "か": "が", "き": "ぎ", "く": "ぐ", "け": "げ", "こ": "ご",
  "さ": "ざ", "し": "じ", "す": "ず", "せ": "ぜ", "そ": "ぞ",
  "た": "だ", "ち": "ぢ", "つ": "づ", "て": "で", "と": "ど",
  "は": "ば", "ひ": "び", "ふ": "ぶ", "へ": "べ", "ほ": "ぼ",
};

const semiVoicedKana: Record<string, string> = {
  "は": "ぱ", "ひ": "ぴ", "ふ": "ぷ", "へ": "ぺ", "ほ": "ぽ",
};

function toKatakana(value: string) {
  return value.replace(/[ぁ-ゖ]/g, (char) =>
    String.fromCharCode(char.charCodeAt(0) + 0x60)
  );
}

function toHiragana(value: string) {
  return value.replace(/[ァ-ヶ]/g, (char) =>
    String.fromCharCode(char.charCodeAt(0) - 0x60)
  );
}

function convertRomaji(value: string, script: Script) {
  const input = value.toLowerCase().replace(/\s+/g, "");
  const keys = Object.keys(romajiMap).sort(
    (a, b) => b.length - a.length
  );

  let result = "";
  let index = 0;

  while (index < input.length) {
    const remaining = input.slice(index);

    if (
      index + 1 < input.length &&
      input[index] === input[index + 1] &&
      !"aeioun".includes(input[index]) &&
      /[bcdfghjklmpqrstvwxyz]/.test(input[index])
    ) {
      result += "っ";
      index++;
      continue;
    }

    if (remaining.startsWith("n'")) {
      result += "ん";
      index += 2;
      continue;
    }

    if (
      input[index] === "n" &&
      index + 1 < input.length &&
      !/[aiueoyn]/.test(input[index + 1])
    ) {
      result += "ん";
      index++;
      continue;
    }

    if (input[index] === "n" && index === input.length - 1) {
      result += "ん";
      index++;
      continue;
    }

    const matched = keys.find((key) => remaining.startsWith(key));

    if (matched) {
      result += romajiMap[matched];
      index += matched.length;
      continue;
    }

    const isIncomplete = keys.some((key) => key.startsWith(remaining));

    if (isIncomplete) break;

    index++;
  }

  return script === "katakana" ? toKatakana(result) : result;
}

function applyMark(
  value: string,
  mark: "dakuten" | "handakuten",
  script: Script
) {
  if (!value) return value;

  const chars = Array.from(value);
  const last = chars.pop() || "";
  const hiragana = toHiragana(last);

  const converted =
    mark === "dakuten"
      ? voicedKana[hiragana] || last
      : semiVoicedKana[hiragana] || last;

  chars.push(
    script === "katakana" ? toKatakana(converted) : converted
  );

  return chars.join("");
}

export default function JapaneseKeyboard() {
  const [script, setScript] = useState<Script>("hiragana");
  const [language, setLanguage] = useState<"id" | "en">("id");
  const [answer, setAnswer] = useState("");
  const [romaji, setRomaji] = useState("");
  const [position, setPosition] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [checked, setChecked] = useState(false);

  const current = questions[position];

  const title = language === "id"
    ? "Latihan Japanese Keyboard"
    : "Japanese Keyboard Practice";

  const prompt = language === "id" ? current.id : current.en;

  function addCharacter(char: string) {
    setAnswer((previous) => previous + char);
    setRomaji("");
    setFeedback("");
    setChecked(false);
  }

  function handleRomaji(event: ChangeEvent<HTMLInputElement>) {
    const value = event.target.value;
    setRomaji(value);
    setAnswer(convertRomaji(value, script));
    setFeedback("");
    setChecked(false);
  }

  function backspace() {
    setAnswer((previous) => Array.from(previous).slice(0, -1).join(""));
    setRomaji("");
    setFeedback("");
    setChecked(false);
  }

  function clearAnswer() {
    setAnswer("");
    setRomaji("");
    setFeedback("");
    setChecked(false);
  }

  function checkAnswer() {
    if (!answer.trim()) {
      setFeedback(
        language === "id"
          ? "Masukkan jawaban terlebih dahulu."
          : "Please enter your answer first."
      );
      return;
    }

    const normalized = toHiragana(answer).replace(/\s/g, "");
    const expected = toHiragana(current.answer);

    setChecked(true);

    if (normalized === expected) {
      setFeedback(
        language === "id"
          ? "Benar! Hebat! 🎉"
          : "Correct! Excellent! 🎉"
      );
    } else {
      setFeedback(
        language === "id"
          ? `Belum tepat. Jawaban yang benar: ${current.answer}`
          : `Not quite. Correct answer: ${current.answer}`
      );
    }
  }

  function nextQuestion() {
    setPosition((previous) => (previous + 1) % questions.length);
    clearAnswer();
  }

  const rows = hiraganaRows.map((row) =>
    row.map((char) =>
      script === "katakana" ? toKatakana(char) : char
    )
  );

  const smallKeys = smallKana.map((char) =>
    script === "katakana" ? toKatakana(char) : char
  );

  return (
    <main className="min-h-screen bg-[#faf8f4] px-4 py-8 text-[#292522]">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <a
            href="/"
            className="text-sm font-bold text-[#a92335] hover:underline"
          >
            ← NIHORA
          </a>

          <button
            onClick={() =>
              setLanguage((previous) =>
                previous === "id" ? "en" : "id"
              )
            }
            className="rounded-xl border bg-white px-4 py-2 text-sm font-bold"
          >
            {language === "id" ? "🇮🇩 Indonesia" : "🇬🇧 English"}
          </button>
        </div>

        <header className="mb-8 text-center">
          <p className="mb-2 text-sm font-bold uppercase tracking-[0.2em] text-[#a92335]">
            NIHORA • Japanese Learning
          </p>

          <h1 className="text-3xl font-black sm:text-4xl">
            {title}
          </h1>

          <p className="mt-3 text-gray-500">
            {language === "id"
              ? "Kenali karakter dan berlatih mengetik bahasa Jepang."
              : "Recognize characters and practice Japanese typing."}
          </p>
        </header>

        <section className="mb-5 rounded-3xl border bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center justify-between gap-3">
            <span className="text-sm font-bold text-gray-500">
              {language === "id" ? "LATIHAN" : "PRACTICE"}
            </span>

            <span className="rounded-full bg-[#f8e9eb] px-3 py-1 text-sm font-bold text-[#a92335]">
              {position + 1}/{questions.length}
            </span>
          </div>

          <div className="rounded-2xl bg-[#faf8f4] p-6 text-center">
            <p className="text-sm text-gray-500">
              {language === "id"
                ? "Terjemahkan ke bahasa Jepang"
                : "Translate into Japanese"}
            </p>

            <h2 className="mt-3 text-3xl font-black sm:text-4xl">
              {prompt}
            </h2>
          </div>

          <div className="mt-5">
            <label className="mb-2 block text-sm font-bold">
              {language === "id"
                ? "Jawaban bahasa Jepang"
                : "Japanese answer"}
            </label>

            <div className="min-h-20 rounded-2xl border-2 border-[#eadcda] bg-white p-4">
              <p className="break-all text-3xl font-bold tracking-wide">
                {answer || (
                  <span className="text-gray-300">あ い う え お</span>
                )}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <label className="mb-2 block text-sm font-bold">
              {language === "id"
                ? "Atau ketik Romaji"
                : "Or type Romaji"}
            </label>

            <input
              value={romaji}
              onChange={handleRomaji}
              placeholder="Contoh: ohayou"
              className="w-full rounded-xl border p-3 outline-none focus:border-[#a92335]"
              autoComplete="off"
              spellCheck={false}
            />

            <p className="mt-2 text-xs text-gray-400">
              {language === "id"
                ? "Romaji akan dikonversi otomatis menjadi kana."
                : "Romaji will automatically convert into kana."}
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              onClick={() => setScript("hiragana")}
              className={`flex-1 rounded-xl p-3 font-bold ${
                script === "hiragana"
                  ? "bg-[#a92335] text-white"
                  : "border bg-white"
              }`}
            >
              あ Hiragana
            </button>

            <button
              onClick={() => setScript("katakana")}
              className={`flex-1 rounded-xl p-3 font-bold ${
                script === "katakana"
                  ? "bg-[#a92335] text-white"
                  : "border bg-white"
              }`}
            >
              ア Katakana
            </button>
          </div>
        </section>

        <section className="rounded-3xl border bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-black">
              {language === "id" ? "Keyboard Jepang" : "Japanese Keyboard"}
            </h2>

            <span className="text-sm font-bold text-gray-400">
              {script === "hiragana" ? "あ" : "ア"}
            </span>
          </div>

          <div className="space-y-2">
            {rows.map((row, rowIndex) => (
              <div
                key={rowIndex}
                className="flex flex-wrap justify-center gap-2"
              >
                {row.map((char) => (
                  <button
                    key={char}
                    onClick={() => addCharacter(char)}
                    className="h-12 min-w-12 rounded-xl border bg-[#faf8f4] text-xl font-bold transition hover:border-[#a92335] hover:bg-[#f8e9eb] active:scale-95"
                  >
                    {char}
                  </button>
                ))}
              </div>
            ))}
          </div>

          <div className="mt-5 border-t pt-5">
            <p className="mb-3 text-sm font-bold text-gray-500">
              {language === "id" ? "KANA KECIL" : "SMALL KANA"}
            </p>

            <div className="flex flex-wrap justify-center gap-2">
              {smallKeys.map((char) => (
                <button
                  key={char}
                  onClick={() => addCharacter(char)}
                  className="h-11 min-w-11 rounded-xl border bg-white text-lg font-bold hover:bg-[#f8e9eb]"
                >
                  {char}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 border-t pt-5">
            <p className="mb-3 text-sm font-bold text-gray-500">
              {language === "id" ? "TOMBOL KHUSUS" : "SPECIAL KEYS"}
            </p>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                onClick={() =>
                  setAnswer((previous) =>
                    applyMark(previous, "dakuten", script)
                  )
                }
                className="rounded-xl border p-3 font-bold hover:bg-[#f8e9eb]"
              >
                ゛ Dakuten
              </button>

              <button
                onClick={() =>
                  setAnswer((previous) =>
                    applyMark(previous, "handakuten", script)
                  )
                }
                className="rounded-xl border p-3 font-bold hover:bg-[#f8e9eb]"
              >
                ゜ Handakuten
              </button>

              <button
                onClick={() => addCharacter("ー")}
                className="rounded-xl border p-3 font-bold hover:bg-[#f8e9eb]"
              >
                ー
              </button>

              <button
                onClick={() => addCharacter(" ")}
                className="rounded-xl border p-3 font-bold hover:bg-[#f8e9eb]"
              >
                {language === "id" ? "Spasi" : "Space"}
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2">
            <button
              onClick={backspace}
              className="rounded-xl border p-3 font-bold hover:bg-gray-100"
            >
              ⌫ {language === "id" ? "Hapus satu" : "Backspace"}
            </button>

            <button
              onClick={clearAnswer}
              className="rounded-xl border p-3 font-bold hover:bg-gray-100"
            >
              {language === "id" ? "Hapus semua" : "Clear all"}
            </button>
          </div>

          <button
            onClick={checkAnswer}
            className="mt-4 w-full rounded-xl bg-[#a92335] p-4 font-bold text-white hover:bg-[#8f1d2d]"
          >
            ✓ {language === "id" ? "Periksa Jawaban" : "Check Answer"}
          </button>

          {feedback && (
            <div
              className={`mt-4 rounded-xl p-4 text-center font-bold ${
                checked && toHiragana(answer).replace(/\s/g, "") ===
                  toHiragana(current.answer)
                  ? "bg-green-50 text-green-700"
                  : "bg-[#faf0f0] text-[#a92335]"
              }`}
            >
              {feedback}
            </div>
          )}

          {checked &&
            toHiragana(answer).replace(/\s/g, "") ===
              toHiragana(current.answer) && (
              <button
                onClick={nextQuestion}
                className="mt-4 w-full rounded-xl border border-[#a92335] p-4 font-bold text-[#a92335] hover:bg-[#f8e9eb]"
              >
                {language === "id" ? "Soal Berikutnya →" : "Next Question →"}
              </button>
            )}
        </section>

        <footer className="mt-8 text-center text-sm text-gray-400">
          NIHORA Japanese Learning Platform
        </footer>
      </div>
    </main>
  );
}

