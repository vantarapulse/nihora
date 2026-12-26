const fs = require("fs");
const path = require("path");
const Module = require("module");
const ts = require("typescript");

const file = path.resolve("src/lib/japanese/romaji.ts");
const source = fs.readFileSync(file, "utf8");

const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;

const loaded = new Module(file, module);
loaded.filename = file;
loaded.paths = Module._nodeModulePaths(path.dirname(file));
loaded._compile(compiled, file);

const { convertRomaji, toKatakana, toHiragana } = loaded.exports;

const tests = [
  ["Kya", () => convertRomaji("kya"), "きゃ"],
  ["Shi", () => convertRomaji("shi"), "し"],
  ["Chi", () => convertRomaji("chi"), "ち"],
  ["Tsu", () => convertRomaji("tsu"), "つ"],
  ["Nihongo", () => convertRomaji("nihongo"), "にほんご"],
  ["Gakkou", () => convertRomaji("gakkou"), "がっこう"],
  ["Konnichiwa", () => convertRomaji("konnichiwa"), "こんにちわ"],
  ["Matcha", () => convertRomaji("matcha"), "まっちゃ"],
  ["Maccha", () => convertRomaji("maccha"), "まっちゃ"],
  ["Toukyou", () => convertRomaji("toukyou"), "とうきょう"],
  ["N apostrophe", () => convertRomaji("n'ya"), "んや"],
  ["NN", () => convertRomaji("nn"), "ん"],
  ["NNA", () => convertRomaji("nna"), "んな"],
  ["NYA", () => convertRomaji("nya"), "にゃ"],
  ["Dakuten", () => convertRomaji("ga"), "が"],
  ["Handakuten", () => convertRomaji("pa"), "ぱ"],
  ["Small tsu", () => convertRomaji("xtsu"), "っ"],
  ["Katakana", () => toKatakana("こんにちは"), "コンニチハ"],
  ["Hiragana", () => toHiragana("コンニチハ"), "こんにちは"],
];

let passed = 0;
let failed = 0;

console.log("\n===== NIHORA ROMAJI TEST =====\n");

for (const [name, run, expected] of tests) {
  const actual = run();
  const ok = actual === expected;

  if (ok) passed++;
  else failed++;

  console.log(
    `${ok ? "PASS" : "FAIL"} | ${name} | Expected: ${expected} | Actual: ${actual}`
  );
}

console.log("\n===== SUMMARY =====");
console.log(`PASS : ${passed}`);
console.log(`FAIL : ${failed}`);
console.log(`TOTAL: ${tests.length}`);

if (failed > 0) {
  process.exitCode = 1;
}
