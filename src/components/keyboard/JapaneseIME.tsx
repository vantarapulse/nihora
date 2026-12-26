
"use client";

import { useState } from "react";

type Candidate = {
  kanji: string;
  meaning: string;
};

const dictionary: Record<string, Candidate[]> = {
  "はし": [
    { kanji: "橋", meaning: "Jembatan" },
    { kanji: "箸", meaning: "Sumpit" },
    { kanji: "端", meaning: "Ujung / tepi" },
  ],
  "わたし": [
    { kanji: "私", meaning: "Saya" },
  ],
  "にほん": [
    { kanji: "日本", meaning: "Jepang" },
  ],
  "にほんご": [
    { kanji: "日本語", meaning: "Bahasa Jepang" },
  ],
  "がくせい": [
    { kanji: "学生", meaning: "Pelajar / mahasiswa" },
  ],
  "せんせい": [
    { kanji: "先生", meaning: "Guru" },
  ],
  "ともだち": [
    { kanji: "友達", meaning: "Teman" },
  ],
  "がっこう": [
    { kanji: "学校", meaning: "Sekolah" },
  ],
  "せんしゅう": [
    { kanji: "先週", meaning: "Minggu lalu" },
  ],
  "きょう": [
    { kanji: "今日", meaning: "Hari ini" },
    { kanji: "京", meaning: "Ibu kota (karakter)" },
  ],
  "あした": [
    { kanji: "明日", meaning: "Besok" },
  ],
  "きのう": [
    { kanji: "昨日", meaning: "Kemarin" },
  ],
  "でんしゃ": [
    { kanji: "電車", meaning: "Kereta listrik" },
  ],
  "くるま": [
    { kanji: "車", meaning: "Mobil / kendaraan" },
  ],
  "みず": [
    { kanji: "水", meaning: "Air" },
  ],
  "ほん": [
    { kanji: "本", meaning: "Buku" },
  ],
  "ねこ": [
    { kanji: "猫", meaning: "Kucing" },
  ],
  "いぬ": [
    { kanji: "犬", meaning: "Anjing" },
  ],
  "やま": [
    { kanji: "山", meaning: "Gunung" },
  ],
  "かわ": [
    { kanji: "川", meaning: "Sungai" },
    { kanji: "皮", meaning: "Kulit" },
  ],
  "あめ": [
    { kanji: "雨", meaning: "Hujan" },
    { kanji: "飴", meaning: "Permen" },
  ],
  "はな": [
    { kanji: "花", meaning: "Bunga" },
    { kanji: "鼻", meaning: "Hidung" },
  ],
  "たべる": [
    { kanji: "食べる", meaning: "Makan" },
  ],
  "のむ": [
    { kanji: "飲む", meaning: "Minum" },
  ],
  "みる": [
    { kanji: "見る", meaning: "Melihat" },
  ],
  "いく": [
    { kanji: "行く", meaning: "Pergi" },
  ],
  "くる": [
    { kanji: "来る", meaning: "Datang" },
  ],
  "かえる": [
    { kanji: "帰る", meaning: "Pulang" },
    { kanji: "変える", meaning: "Mengubah" },
  ],
  "おはよう": [
    { kanji: "おはよう", meaning: "Selamat pagi (umumnya ditulis Hiragana)" },
  ],
  "ありがとう": [
    { kanji: "ありがとう", meaning: "Terima kasih (umumnya ditulis Hiragana)" },
  ],
};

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

  shi: "し", chi: "ち", tsu: "つ", fu: "ふ", ji: "じ",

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

function convertRomaji(input: string): string {
  const value = input.toLowerCase();
  const keys = Object.keys(romajiMap).sort(
    (a, b) => b.length - a.length
  );

  let result = "";
  let index = 0;

  while (index < value.length) {
    const remaining = value.slice(index);

    if (
      index + 1 < value.length &&
      value[index] === value[index + 1] &&
      /[bcdfghjklmpqrstvwxyz]/.test(value[index]) &&
      value[index] !== "n"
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
      value[index] === "n" &&
      index + 1 < value.length &&
      !/[aiueoyn]/.test(value[index + 1])
    ) {
      result += "ん";
      index++;
      continue;
    }

    if (
      value[index] === "n" &&
      index === value.length - 1
    ) {
      result += "ん";
      index++;
      continue;
    }

    const match = keys.find((key) => remaining.startsWith(key));

    if (match) {
      result += romajiMap[match];
      index += match.length;
      continue;
    }

    const incomplete = keys.some((key) => key.startsWith(remaining));

    if (incomplete) break;

    index++;
  }

  return result;
}

export default function JapaneseIME() {
  const [romaji, setRomaji] = useState("");
  const [reading, setReading] = useState("");
  const [output, setOutput] = useState("");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [message, setMessage] = useState("");

  function updateRomaji(value: string) {
    setRomaji(value);
    setReading(convertRomaji(value));
    setOutput(convertRomaji(value));
    setCandidates([]);
    setMessage("");
  }

  function addKana(char: string) {
    const next = reading + char;
    setReading(next);
    setOutput(next);
    setRomaji("");
    setCandidates([]);
    setMessage("");
  }

  function convertToKanji() {
    const key = reading.trim();

    if (!key) {
      setMessage("Masukkan Hiragana terlebih dahulu.");
      return;
    }

    const found = dictionary[key] || [];

    setCandidates(found);

    if (found.length === 0) {
      setMessage(
        "Belum ada kandidat dalam kamus lokal. Hiragana tetap dapat digunakan."
      );
    } else {
      setMessage("Pilih Kanji atau kata yang sesuai dengan konteks.");
    }
  }

  function chooseCandidate(candidate: Candidate) {
    setOutput(candidate.kanji);
    setCandidates([]);
    setMessage(`Dipilih: ${candidate.meaning}`);
  }

  function backspace() {
    const next = Array.from(reading).slice(0, -1).join("");
    setReading(next);
    setOutput(next);
    setRomaji("");
    setCandidates([]);
    setMessage("");
  }

  function clearAll() {
    setRomaji("");
    setReading("");
    setOutput("");
    setCandidates([]);
    setMessage("");
  }

  function handleEnter() {
    if (candidates.length > 0) {
      chooseCandidate(candidates[0]);
    } else {
      convertToKanji();
    }
  }

  return (
    <main className="min-h-screen bg-[#faf8f4] px-4 py-8 text-[#292522]">
      <div className="mx-auto max-w-4xl">
        <a
          href="/"
          className="font-bold text-[#a92335]"
        >
          ← NIHORA
        </a>

        <header className="my-8 text-center">
          <p className="text-sm font-bold tracking-widest text-[#a92335]">
            NIHORA JAPANESE INPUT METHOD
          </p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">
            Japanese IME
          </h1>
          <p className="mt-3 text-gray-500">
            Ketik Romaji, ubah menjadi Hiragana, lalu pilih kandidat Kanji.
          </p>
        </header>

        <section className="rounded-3xl border bg-white p-5 shadow-sm sm:p-7">
          <label className="mb-2 block font-bold">
            1. Ketik Romaji
          </label>

          <input
            value={romaji}
            onChange={(event) => updateRomaji(event.target.value)}
            placeholder="Contoh: hashi, nihongo, gakusei"
            className="w-full rounded-xl border p-4 text-lg outline-none focus:border-[#a92335]"
            autoComplete="off"
            spellCheck={false}
          />

          <div className="mt-5">
            <label className="mb-2 block font-bold">
              2. Hasil Hiragana
            </label>

            <div className="min-h-16 rounded-xl border-2 border-[#eadcda] bg-[#faf8f4] p-4">
              <p className="break-all text-3xl font-bold">
                {reading || <span className="text-gray-300">はし</span>}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <label className="mb-2 block font-bold">
              3. Hasil pilihan
            </label>

            <div className="min-h-16 rounded-xl border-2 border-[#a92335] bg-white p-4">
              <p className="break-all text-3xl font-black text-[#a92335]">
                {output || <span className="text-gray-300">Kanji / Hiragana</span>}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              onClick={convertToKanji}
              className="rounded-xl bg-[#a92335] p-4 font-bold text-white"
            >
              Space · Cari Kanji
            </button>

            <button
              onClick={handleEnter}
              className="rounded-xl border p-4 font-bold"
            >
              Enter · Pilih
            </button>
          </div>

          {message && (
            <p className="mt-4 rounded-xl bg-[#faf0f0] p-3 text-sm text-[#a92335]">
              {message}
            </p>
          )}

          {candidates.length > 0 && (
            <div className="mt-5">
              <h2 className="mb-3 font-black">
                Kandidat Kanji
              </h2>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {candidates.map((candidate) => (
                  <button
                    key={`${candidate.kanji}-${candidate.meaning}`}
                    onClick={() => chooseCandidate(candidate)}
                    className="rounded-2xl border p-4 text-left transition hover:border-[#a92335] hover:bg-[#faf0f0]"
                  >
                    <span className="block text-3xl font-black">
                      {candidate.kanji}
                    </span>
                    <span className="mt-1 block text-sm text-gray-500">
                      {candidate.meaning}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-7 border-t pt-5">
            <h2 className="mb-3 font-black">
              Keyboard Hiragana
            </h2>

            <div className="space-y-2">
              {kanaRows.map((row, index) => (
                <div
                  key={index}
                  className="flex flex-wrap justify-center gap-2"
                >
                  {row.map((char) => (
                    <button
                      key={char}
                      onClick={() => addKana(char)}
                      className="h-12 min-w-12 rounded-xl border bg-[#faf8f4] text-xl font-bold hover:border-[#a92335] hover:bg-[#faf0f0]"
                    >
                      {char}
                    </button>
                  ))}
                </div>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                onClick={backspace}
                className="rounded-xl border p-3 font-bold"
              >
                ⌫ Hapus satu
              </button>

              <button
                onClick={clearAll}
                className="rounded-xl border p-3 font-bold"
              >
                Hapus semua
              </button>
            </div>
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-gray-400">
          NIHORA Japanese Learning Platform · Local IME prototype
        </p>
      </div>
    </main>
  );
}
