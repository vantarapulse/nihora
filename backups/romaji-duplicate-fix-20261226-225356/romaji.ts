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
  jya: "じゃ", jyu: "じゅ", jyo: "じょ",
  bya: "びゃ", byu: "びゅ", byo: "びょ",
  pya: "ぴゃ", pyu: "ぴゅ", pyo: "ぴょ",

  shi: "し", chi: "ち", tsu: "つ", fu: "ふ", ji: "じ",
  she: "しぇ", che: "ちぇ", je: "じぇ",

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

  kya: "きゃ",

  a: "あ", i: "い", u: "う", e: "え", o: "お",

  xtsu: "っ", ltsu: "っ", xtu: "っ", ltu: "っ",
  xya: "ゃ", xyu: "ゅ", xyo: "ょ",
  lya: "ゃ", lyu: "ゅ", lyo: "ょ",
  xwa: "ゎ", lwa: "ゎ",
  xa: "ぁ", xi: "ぃ", xu: "ぅ", xe: "ぇ", xo: "ぉ",
  la: "ぁ", li: "ぃ", lu: "ぅ", le: "ぇ", lo: "ぉ",
};

const romajiKeys = Object.keys(romajiMap).sort(
  (a, b) => b.length - a.length
);

export function convertRomaji(input: string): string {
  const value = input.toLowerCase().replace(/\s+/g, "");

  let result = "";
  let index = 0;

  while (index < value.length) {
    const remaining = value.slice(index);
    const current = value[index];
    const next = value[index + 1];

    // n' selalu menghasilkan ん
    if (remaining.startsWith("n'")) {
      result += "ん";
      index += 2;
      continue;
    }

    // nn di akhir input menghasilkan satu ん
    if (
      current === "n" &&
      next === "n" &&
      index + 2 === value.length
    ) {
      result += "ん";
      index += 2;
      continue;
    }

    // Bunyi konsonan ganda: gakkou -> がっこう
    if (
      next &&
      current === next &&
      /[bcdfghjklmpqrstvwxyz]/.test(current) &&
      current !== "n"
    ) {
      result += "っ";
      index++;
      continue;
    }

    // Bunyi nasal n sebelum konsonan atau di akhir input
    if (
      current === "n" &&
      (
        index === value.length - 1 ||
        (next !== "y" && !/[aiueo]/.test(next))
      )
    ) {
      result += "ん";
      index++;
      continue;
    }

    // Cari kombinasi Romaji terpanjang
    const match = romajiKeys.find((key) =>
      remaining.startsWith(key)
    );

    if (match) {
      result += romajiMap[match];
      index += match.length;
      continue;
    }

    // Tunggu jika input masih merupakan awal kombinasi Romaji
    const incomplete = romajiKeys.some((key) =>
      key.startsWith(remaining)
    );

    if (incomplete) {
      break;
    }

    // Pertahankan karakter yang tidak dikenal
    result += current;
    index++;
  }

  return result;
}

export function toKatakana(value: string): string {
  return value.replace(/[ぁ-ゖ]/g, (char) =>
    String.fromCharCode(char.charCodeAt(0) + 0x60)
  );
}

export function toHiragana(value: string): string {
  return value.replace(/[ァ-ヶ]/g, (char) =>
    String.fromCharCode(char.charCodeAt(0) - 0x60)
  );
}