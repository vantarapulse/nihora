
"use client";

import { useEffect, useMemo, useState } from "react";

type Script = "hiragana" | "katakana";

type JapaneseKeyboardProps = {
  initialScript?: Script;
};

const questions = [
  { id: "Selamat pagi", en: "Good morning", answer: "おはよう" },
  { id: "Selamat siang", en: "Good afternoon", answer: "こんにちは" },
  { id: "Selamat malam", en: "Good evening", answer: "こんばんは" },
  { id: "Selamat tidur", en: "Good night", answer: "おやすみ" },
  { id: "Sampai jumpa", en: "Goodbye", answer: "さようなら" },
  { id: "Terima kasih", en: "Thank you", answer: "ありがとう" },
  { id: "Maaf", en: "Sorry", answer: "ごめんなさい" },
  { id: "Permisi", en: "Excuse me", answer: "すみません" },
  { id: "Tolong", en: "Please", answer: "おねがいします" },
  { id: "Ya", en: "Yes", answer: "はい" },
  { id: "Tidak", en: "No", answer: "いいえ" },
  { id: "Air", en: "Water", answer: "みず" },
  { id: "Teh", en: "Tea", answer: "おちゃ" },
  { id: "Nasi", en: "Rice / Meal", answer: "ごはん" },
  { id: "Kucing", en: "Cat", answer: "ねこ" },
  { id: "Anjing", en: "Dog", answer: "いぬ" },
  { id: "Teman", en: "Friend", answer: "ともだち" },
  { id: "Sekolah", en: "School", answer: "がっこう" },
  { id: "Guru", en: "Teacher", answer: "せんせい" },
  { id: "Murid", en: "Student", answer: "がくせい" },
  { id: "Buku", en: "Book", answer: "ほん" },
  { id: "Kereta", en: "Train", answer: "でんしゃ" },
  { id: "Mobil", en: "Car", answer: "くるま" },
  { id: "Gunung", en: "Mountain", answer: "やま" },
  { id: "Sungai", en: "River", answer: "かわ" },
  { id: "Bunga", en: "Flower", answer: "はな" },
  { id: "Langit", en: "Sky", answer: "そら" },
  { id: "Pagi", en: "Morning", answer: "あさ" },
  { id: "Malam", en: "Night", answer: "よる" },
  { id: "Enak", en: "Delicious", answer: "おいしい" },
];

const kanaRows = [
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
  ji: "じ",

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
  n: "ん",
};

const dakuten: Record<string, string> = {
  か: "が", き: "ぎ", く: "ぐ", け: "げ", こ: "ご",
  さ: "ざ", し: "じ", す: "ず", せ: "ぜ", そ: "ぞ",
  た: "だ", ち: "ぢ", つ: "づ", て: "で", と: "ど",
  は: "ば", ひ: "び", ふ: "ぶ", へ: "べ", ほ: "ぼ",
};

const handakuten: Record<string, string> = {
  は: "ぱ", ひ: "ぴ", ふ: "ぷ", へ: "ぺ", ほ: "ぽ",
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

function convertRomaji(value: string) {
  const input = value.toLowerCase().replace(/\s+/g, "");

  const keys = Object.keys(romajiMap).sort(
    (a, b) => b.length - a.length
  );

  let result = "";
  let i = 0;

  while (i < input.length) {
    // Konsonan ganda: gakkou -> がっこう
    if (
      i + 1 < input.length &&
      input[i] === input[i + 1] &&
      /[bcdfghjklmpqrstvwxyz]/.test(input[i]) &&
      input[i] !== "n"
    ) {
      result += "っ";
      i++;
      continue;
    }

    // Bunyi n sebelum konsonan atau di akhir kata
    if (
      input[i] === "n" &&
      (
        i === input.length - 1 ||
        !/[aiueoy]/.test(input[i + 1])
      )
    ) {
      result += "ん";
      i++;
      continue;
    }

    const match = keys.find((key) =>
      input.startsWith(key, i)
    );

    if (match) {
      result += romajiMap[match];
      i += match.length;
    } else {
      result += input[i];
      i++;
    }
  }

  return result;
}

export default function JapaneseKeyboard({
  initialScript = "hiragana",
}: JapaneseKeyboardProps) {
  const [script, setScript] = useState<Script>(initialScript);
  const [language, setLanguage] = useState<"id" | "en">("id");
  const [answer, setAnswer] = useState("");
  const [romaji, setRomaji] = useState("");
  const [position, setPosition] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setScript(initialScript);
  }, [initialScript]);

  const current = questions[position];

  const rows = useMemo(
    () =>
      kanaRows.map((row) =>
        row.map((char) =>
          script === "katakana" ? toKatakana(char) : char
        )
      ),
    [script]
  );

  function addCharacter(char: string) {
    setAnswer((previous) => previous + char);
    setRomaji("");
    setFeedback("");
    setChecked(false);
  }

  function handleRomaji(value: string) {
    setRomaji(value);

    const converted = convertRomaji(value);

    setAnswer(
      script === "katakana"
        ? toKatakana(converted)
        : converted
    );

    setFeedback("");
    setChecked(false);
  }

  function changeScript(next: Script) {
    setScript(next);

    setAnswer((previous) =>
      next === "katakana"
        ? toKatakana(previous)
        : toHiragana(previous)
    );

    setFeedback("");
    setChecked(false);
  }

  function applyDakuten(type: "dakuten" | "handakuten") {
    setAnswer((previous) => {
      if (!previous) return previous;

      const chars = Array.from(previous);
      const last = chars.pop()!;
      const hira = toHiragana(last);

      const converted =
        type === "dakuten"
          ? dakuten[hira] || hira
          : handakuten[hira] || hira;

      chars.push(
        script === "katakana"
          ? toKatakana(converted)
          : converted
      );

      return chars.join("");
    });

    setFeedback("");
    setChecked(false);
  }

  function backspace() {
    setAnswer((previous) =>
      Array.from(previous).slice(0, -1).join("")
    );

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
    const normalized = toHiragana(answer).replace(/\s/g, "");
    const expected = current.answer;

    setChecked(true);

    if (normalized === expected) {
      setFeedback(
        language === "id"
          ? "✓ Benar! Jawaban kamu tepat."
          : "✓ Correct! Excellent work."
      );
    } else {
      setFeedback(
        language === "id"
          ? "Belum tepat. Coba periksa kembali."
          : "Not quite. Try again."
      );
    }
  }

  function nextQuestion() {
    setPosition((previous) =>
      previous >= questions.length - 1 ? 0 : previous + 1
    );

    clearAnswer();
  }

  const isCorrect =
    toHiragana(answer).replace(/\s/g, "") === current.answer;

  return (
    <main className="min-h-screen bg-[#faf8f4] px-4 py-8 text-[#292522]">
      <div className="mx-auto max-w-4xl">

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold tracking-widest text-rose-700">
              NIHORA LEARNING LAB
            </p>

            <h1 className="mt-2 text-3xl font-black">
              Japanese Typing Practice
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Latihan mengetik bahasa Jepang dengan keyboard NIHORA.
            </p>
          </div>

          <select
            value={language}
            onChange={(event) =>
              setLanguage(event.target.value as "id" | "en")
            }
            className="rounded-xl border bg-white px-4 py-2"
          >
            <option value="id">Bahasa Indonesia</option>
            <option value="en">English</option>
          </select>
        </header>

        <section className="mb-6 rounded-3xl border border-rose-100 bg-white p-6 shadow-sm">

          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm font-bold text-rose-700">
              {language === "id" ? "Latihan mengetik" : "Typing exercise"}
            </span>

            <span className="text-sm font-bold text-gray-500">
              {position + 1} / {questions.length}
            </span>
          </div>

          <div className="mb-5 h-2 overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-rose-700 transition-all"
              style={{
                width: `${((position + 1) / questions.length) * 100}%`,
              }}
            />
          </div>

          <p className="text-center text-sm text-gray-500">
            {language === "id"
              ? "Ketik dalam bahasa Jepang:"
              : "Type in Japanese:"}
          </p>

          <h2 className="my-3 text-center text-3xl font-black">
            {language === "id" ? current.id : current.en}
          </h2>

          <div className="mb-5 flex justify-center gap-2">
            <button
              onClick={() => changeScript("hiragana")}
              className={`rounded-xl px-5 py-2 font-bold ${
                script === "hiragana"
                  ? "bg-rose-700 text-white"
                  : "bg-gray-100 text-gray-700"
              }`}
            >
              あ Hiragana
            </button>

            <button
              onClick={() => changeScript("katakana")}
              className={`rounded-xl px-5 py-2 font-bold ${
                script === "katakana"
                  ? "bg-rose-700 text-white"
                  : "bg-gray-100 text-gray-700"
              }`}
            >
              ア Katakana
            </button>
          </div>

          <div className="rounded-2xl border-2 border-rose-100 bg-rose-50 p-5">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">
              {language === "id" ? "Jawaban kamu" : "Your answer"}
            </p>

            <div className="min-h-12 break-all text-3xl font-bold">
              {answer || (
                <span className="text-gray-300">日本語...</span>
              )}
            </div>
          </div>

          <label className="mt-5 block text-sm font-bold">
            {language === "id"
              ? "Atau ketik romaji di sini"
              : "Or type romaji here"}
          </label>

          <input
            value={romaji}
            onChange={(event) => handleRomaji(event.target.value)}
            placeholder="Contoh: ohayou"
            className="mt-2 w-full rounded-xl border border-gray-200 bg-white p-4 text-lg outline-none focus:border-rose-500"
          />

        </section>

        <section className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">

          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-black">
              {language === "id" ? "Keyboard Jepang" : "Japanese keyboard"}
            </h2>

            <span className="text-sm text-gray-400">
              {script === "hiragana" ? "Hiragana" : "Katakana"}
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
                    className="h-12 min-w-12 rounded-xl border border-gray-200 bg-gray-50 text-xl font-bold transition hover:border-rose-400 hover:bg-rose-50 active:scale-95"
                  >
                    {char}
                  </button>
                ))}
              </div>
            ))}

            <div className="flex flex-wrap justify-center gap-2 border-t pt-4">
              {smallKana.map((char) => (
                <button
                  key={char}
                  onClick={() =>
                    addCharacter(
                      script === "katakana"
                        ? toKatakana(char)
                        : char
                    )
                  }
                  className="h-11 min-w-11 rounded-xl border border-gray-200 bg-gray-50 text-lg font-bold hover:bg-rose-50"
                >
                  {script === "katakana" ? toKatakana(char) : char}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap justify-center gap-2 pt-2">

              <button
                onClick={() => applyDakuten("dakuten")}
                className="rounded-xl border px-4 py-3 font-bold hover:bg-rose-50"
              >
                ゛ Dakuten
              </button>

              <button
                onClick={() => applyDakuten("handakuten")}
                className="rounded-xl border px-4 py-3 font-bold hover:bg-rose-50"
              >
                ゜ Handakuten
              </button>

              <button
                onClick={() => addCharacter(" ")}
                className="rounded-xl border px-5 py-3 font-bold hover:bg-rose-50"
              >
                Space
              </button>

              <button
                onClick={backspace}
                className="rounded-xl border px-4 py-3 font-bold hover:bg-rose-50"
              >
                ⌫
              </button>

              <button
                onClick={clearAnswer}
                className="rounded-xl border px-4 py-3 font-bold hover:bg-rose-50"
              >
                Clear
              </button>

            </div>
          </div>

          <button
            onClick={checkAnswer}
            className="mt-6 w-full rounded-xl bg-rose-700 p-4 font-black text-white hover:bg-rose-800"
          >
            {language === "id"
              ? "✓ Periksa Jawaban"
              : "✓ Check Answer"}
          </button>

          {feedback && (
            <div
              className={`mt-4 rounded-xl p-4 text-center font-bold ${
                isCorrect
                  ? "bg-green-50 text-green-700"
                  : "bg-rose-50 text-rose-700"
              }`}
            >
              {feedback}
            </div>
          )}

          {checked && isCorrect && (
            <button
              onClick={nextQuestion}
              className="mt-4 w-full rounded-xl border border-rose-700 p-4 font-bold text-rose-700 hover:bg-rose-50"
            >
              {position === questions.length - 1
                ? language === "id"
                  ? "Selesai — Ulangi Latihan →"
                  : "Finish — Restart Practice →"
                : language === "id"
                  ? "Soal Berikutnya →"
                  : "Next Question →"}
            </button>
          )}

        </section>

        <div className="mt-6 text-center">
          <a
            href="/keyboard-ime"
            className="font-bold text-rose-700 underline"
          >
            Buka Japanese IME — Konversi Hiragana ke Kanji
          </a>
        </div>

        <footer className="mt-8 text-center text-sm text-gray-400">
          NIHORA Japanese Learning Platform
        </footer>

      </div>
    </main>
  );
}
