const { convertRomaji, toKatakana, toHiragana } = require("./src/lib/japanese/romaji.ts");

const tests = [
  ["konnichiwa", "こんにちは"],
  ["gakkou", "がっこう"],
  ["tokyo", "ときょ"],
  ["shinjuku", "しんじゅく"],
  ["matcha", "まっちゃ"],
  ["kanpai", "かんぱい"],
  ["n'ya", "んや"],
  ["nn", "ん"],
  ["kya", "きゃ"],
  ["shi", "し"],
  ["tsu", "つ"],
  ["fu", "ふ"],
  ["ryokou", "りょこう"],
  ["gakkou", "がっこう"],
];

let passed = 0;

for (const [input, expected] of tests) {
  const actual = convertRomaji(input);
  const ok = actual === expected;

  if (ok) passed++;

  console.log(
    `${ok ? "PASS" : "FAIL"} | ${input} | Expected: ${expected} | Actual: ${actual}`
  );
}

console.log(`\nHASIL: ${passed}/${tests.length} LULUS`);

console.log("\n===== AUDIT KATAKANA =====");
console.log("Hiragana: こんにちは");
console.log("Katakana:", toKatakana("こんにちは"));

console.log("\n===== AUDIT HIRAGANA =====");
console.log("Katakana: コンニチハ");
console.log("Hiragana:", toHiragana("コンニチハ"));
