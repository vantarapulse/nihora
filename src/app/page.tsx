
"use client";

import { useState } from "react";
import Link from "next/link";

export default function Home() {
  const [language, setLanguage] = useState<"id" | "en">("id");
  const id = language === "id";

  const courses = [
    {
      icon: "あ",
      title: "Hiragana",
      subtitle: id ? "46 karakter dasar" : "46 basic characters",
      progress: 80,
      href: "/hiragana",
      color: "bg-rose-100 text-rose-700",
    },
    {
      icon: "ア",
      title: "Katakana",
      subtitle: id ? "46 karakter dasar" : "46 basic characters",
      progress: 45,
      href: "/katakana",
      color: "bg-orange-100 text-orange-700",
    },
    {
      icon: "漢",
      title: "Kanji",
      subtitle: id ? "Karakter Jepang" : "Japanese characters",
      progress: 25,
      href: "/kanji",
      color: "bg-blue-100 text-blue-700",
    },
    {
      icon: "文",
      title: "Grammar",
      subtitle: id ? "Pola kalimat Jepang" : "Japanese grammar",
      progress: 15,
      href: "/grammar",
      color: "bg-purple-100 text-purple-700",
    },
  ];

  return (
    <main className="min-h-screen bg-[#faf8f4] text-[#292522]">
      <header className="sticky top-0 z-20 border-b border-[#eee7df] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-10">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-[#a92335]">
              NIHORA<span className="text-[#292522]">.</span>
            </h1>
            <p className="text-[10px] tracking-[0.25em] text-gray-500">
              YOUR JAPANESE JOURNEY
            </p>
          </div>

          <button
            onClick={() => setLanguage(id ? "en" : "id")}
            className="rounded-full border border-gray-200 px-4 py-2 text-sm font-bold hover:bg-gray-50"
          >
            {id ? "ID | EN" : "EN | ID"}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-9 md:px-10">
        <section className="relative overflow-hidden rounded-[28px] bg-[#972638] p-8 text-white shadow-xl md:p-14">
          <div className="pointer-events-none absolute -right-12 -top-20 text-[240px] font-black text-white/5">
            日本
          </div>

          <div className="relative max-w-2xl">
            <p className="mb-5 text-xs font-bold tracking-[0.25em] text-rose-100">
              {id ? "SELAMAT DATANG DI NIHORA" : "WELCOME TO NIHORA"}
            </p>

            <h2 className="text-4xl font-black leading-tight md:text-5xl">
              {id
                ? "Mulai perjalananmu menguasai bahasa Jepang."
                : "Start your journey to Japanese fluency."}
            </h2>

            <p className="mt-5 max-w-xl leading-7 text-rose-100">
              {id
                ? "Belajar bahasa Jepang secara terarah, menyenangkan, dan terukur dari pemula hingga mahir."
                : "Learn Japanese in a structured, enjoyable, and measurable way."}
            </p>

            <Link
              href="/hiragana"
              className="mt-8 inline-flex rounded-xl bg-white px-7 py-3.5 font-bold text-[#972638] transition hover:bg-rose-100"
            >
              {id ? "Mulai Belajar →" : "Start Learning →"}
            </Link>
          </div>
        </section>

        <section className="mt-11">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-[0.2em] text-[#a92335]">
                {id ? "DASHBOARD BELAJAR" : "LEARNING DASHBOARD"}
              </p>
              <h2 className="mt-2 text-2xl font-black">
                {id ? "Perjalanan Belajarmu" : "Your Learning Journey"}
              </h2>
            </div>

            <span className="rounded-full bg-rose-100 px-5 py-2 text-sm font-bold text-rose-800">
              JLPT N5
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { number: "0", label: id ? "Hari belajar" : "Study days" },
              { number: "0", label: id ? "Kosakata dikuasai" : "Words learned" },
              { number: "0%", label: id ? "Progres keseluruhan" : "Overall progress" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-[#eee7df] bg-white p-6 shadow-sm"
              >
                <p className="text-3xl font-black text-[#a92335]">
                  {item.number}
                </p>
                <p className="mt-2 text-sm text-gray-500">{item.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12">
          <p className="text-xs font-bold tracking-[0.2em] text-[#a92335]">
            {id ? "KURIKULUM NIHORA" : "NIHORA CURRICULUM"}
          </p>

          <h2 className="mb-6 mt-2 text-2xl font-black">
            {id ? "Pilih Materi Belajarmu" : "Choose Your Learning Topic"}
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">
            {courses.map((course) => (
              <div
                key={course.title}
                className="rounded-2xl border border-[#eee7df] bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-xl text-2xl font-bold ${course.color}`}
                >
                  {course.icon}
                </div>

                <h3 className="mt-5 text-xl font-black">
                  {course.title}
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  {course.subtitle}
                </p>

                <div className="mt-5 h-2 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-[#a92335]"
                    style={{ width: `${course.progress}%` }}
                  />
                </div>

                <p className="mt-2 text-xs text-gray-500">
                  {id ? "Progres belajar" : "Learning progress"}: {course.progress}%
                </p>

                <Link
                  href={course.href}
                  className="mt-5 inline-block font-bold text-[#a92335] hover:underline"
                >
                  {id ? "Pelajari →" : "Study now →"}
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12 rounded-2xl border border-[#eee7df] bg-white p-7">
          <h2 className="text-xl font-black">
            {id ? "Target Pembelajaran JLPT" : "JLPT Learning Goals"}
          </h2>

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-5">
            {["N5", "N4", "N3", "N2", "N1"].map((level, index) => (
              <div
                key={level}
                className={`rounded-xl p-4 text-center ${
                  index === 0
                    ? "bg-[#972638] text-white"
                    : "bg-[#f5f2ed] text-gray-500"
                }`}
              >
                <p className="text-2xl font-black">{level}</p>
                <p className="mt-1 text-xs">
                  {index === 0
                    ? id ? "Pemula" : "Beginner"
                    : id ? "Berikutnya" : "Upcoming"}
                </p>
              </div>
            ))}
          </div>
        </section>

        <footer className="py-12 text-center text-sm text-gray-400">
          © 2026 NIHORA.{" "}
          {id
            ? "Belajar Jepang dengan lebih baik."
            : "Learn Japanese better."}
        </footer>
      </div>
    </main>
  );
}
