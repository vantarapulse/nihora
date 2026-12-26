"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type QuizResult = {
  id: number;
  jlpt_level: string;
  score: number;
  total_questions: number;
  completed_at: string;
  quiz_type: string | null;
};

type CourseStats = {
  hiragana: number;
  katakana: number;
  kanji: number;
  grammar: number;
  listening: number;
};

type LearningStats = {
  total_xp: number;
  current_streak: number;
  longest_streak: number;
  last_activity_date: string | null;
};

const initialStats: CourseStats = {
  hiragana: 0,
  katakana: 0,
  kanji: 0,
  grammar: 0,
  listening: 0,
};

const initialLearningStats: LearningStats = {
  total_xp: 0,
  current_streak: 0,
  longest_streak: 0,
  last_activity_date: null,
};

const courseStyles = {
  hiragana: {
    icon: "あ",
    shell: "from-pink-100 to-rose-50",
    iconBg: "bg-pink-500",
    bar: "bg-pink-500",
    tag: "bg-pink-100 text-pink-700",
  },
  katakana: {
    icon: "ア",
    shell: "from-orange-100 to-amber-50",
    iconBg: "bg-orange-500",
    bar: "bg-orange-500",
    tag: "bg-orange-100 text-orange-700",
  },
  kanji: {
    icon: "漢",
    shell: "from-sky-100 to-blue-50",
    iconBg: "bg-sky-500",
    bar: "bg-sky-500",
    tag: "bg-sky-100 text-sky-700",
  },
  grammar: {
    icon: "文",
    shell: "from-violet-100 to-purple-50",
    iconBg: "bg-violet-500",
    bar: "bg-violet-500",
    tag: "bg-violet-100 text-violet-700",
  },
  listening: {
    icon: "🎧",
    shell: "from-indigo-100 to-violet-50",
    iconBg: "bg-indigo-500",
    bar: "bg-indigo-500",
    tag: "bg-indigo-100 text-indigo-700",
  },
};

export default function Home() {
  const [language, setLanguage] = useState<"id" | "en">("id");
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const [results, setResults] = useState<QuizResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");

  const [courseStats, setCourseStats] = useState<CourseStats>(initialStats);
  const [courseTotals, setCourseTotals] = useState<CourseStats>(initialStats);
  const [courseLoading, setCourseLoading] = useState(true);
  const [courseError, setCourseError] = useState("");

  const [learningStats, setLearningStats] =
    useState<LearningStats>(initialLearningStats);
  const [activeStudyDays, setActiveStudyDays] = useState(0);
  const [gamificationLoading, setGamificationLoading] = useState(true);
  const [logoutLoading, setLogoutLoading] = useState(false);

  const id = language === "id";

  const loadQuizHistory = useCallback(
    async (userId: string) => {
      setLoading(true);
      setHistoryError("");

      const { data, error } = await supabase
        .from("quiz_results")
        .select(
          "id, jlpt_level, score, total_questions, completed_at, quiz_type"
        )
        .eq("user_id", userId)
        .order("completed_at", { ascending: false })
        .limit(10);

      if (error) {
        console.error("Quiz history error:", error.message);
        setHistoryError(
          id
            ? "Gagal mengambil riwayat kuis."
            : "Failed to load quiz history."
        );
        setResults([]);
      } else {
        setResults((data ?? []) as QuizResult[]);
      }

      setLoading(false);
    },
    [id]
  );

  const loadGamification = useCallback(
    async (userId: string | null) => {
      setGamificationLoading(true);

      if (!userId) {
        setLearningStats(initialLearningStats);
        setActiveStudyDays(0);
        setGamificationLoading(false);
        return;
      }

      try {
        const [statsResponse, activityResponse] = await Promise.all([
          supabase
            .from("user_learning_stats")
            .select(
              "total_xp, current_streak, longest_streak, last_activity_date"
            )
            .eq("user_id", userId)
            .maybeSingle(),
          supabase
            .from("study_activity")
            .select("activity_date")
            .eq("user_id", userId),
        ]);

        if (statsResponse.error) throw statsResponse.error;
        if (activityResponse.error) throw activityResponse.error;

        setLearningStats(
          (statsResponse.data as LearningStats | null) ??
            initialLearningStats
        );

        const uniqueDays = new Set(
          (activityResponse.data ?? []).map((item) => item.activity_date)
        );
        setActiveStudyDays(uniqueDays.size);
      } catch (error) {
        console.error("Gamification error:", error);
        setLearningStats(initialLearningStats);
        setActiveStudyDays(0);
      } finally {
        setGamificationLoading(false);
      }
    },
    []
  );

  const loadCourseDashboard = useCallback(
    async (userId: string | null) => {
      setCourseLoading(true);
      setCourseError("");

      try {
        const [
          hiraganaCount,
          katakanaCount,
          kanjiCount,
          grammarCount,
        ] = await Promise.all([
          supabase.from("hiragana").select("id", { count: "exact", head: true }),
          supabase.from("katakana").select("id", { count: "exact", head: true }),
          supabase.from("kanji").select("id", { count: "exact", head: true }),
          supabase.from("grammar").select("id", { count: "exact", head: true }),
        ]);

        const countErrors = [
          hiraganaCount.error,
          katakanaCount.error,
          kanjiCount.error,
          grammarCount.error,
        ].filter(Boolean);

        if (countErrors.length > 0) {
          throw new Error(
            countErrors.map((error) => error?.message).join(", ")
          );
        }

        setCourseTotals({
          hiragana: hiraganaCount.count ?? 0,
          katakana: katakanaCount.count ?? 0,
          kanji: kanjiCount.count ?? 0,
          grammar: grammarCount.count ?? 0,
          listening: 1,
        });

        if (!userId) {
          setCourseStats(initialStats);
          return;
        }

        const { data: lessonData, error: lessonError } = await supabase
          .from("lesson_progress")
          .select("course, lesson_key, completed")
          .eq("user_id", userId)
          .eq("completed", true)
          .in("course", ["hiragana", "katakana", "kanji", "listening"]);

        if (lessonError) throw lessonError;

        const { data: grammarData, error: grammarError } = await supabase
          .from("grammar_progress")
          .select("lesson_number, status")
          .eq("user_id", userId)
          .eq("status", "selesai");

        if (grammarError) throw grammarError;

        const uniqueLessons = (course: string) =>
          new Set(
            (lessonData ?? [])
              .filter((item) => item.course === course)
              .map((item) => item.lesson_key)
          ).size;

        const uniqueGrammar = new Set(
          (grammarData ?? []).map((item) => item.lesson_number)
        ).size;

        setCourseStats({
          hiragana: uniqueLessons("hiragana"),
          katakana: uniqueLessons("katakana"),
          kanji: uniqueLessons("kanji"),
          grammar: uniqueGrammar,
          listening: uniqueLessons("listening"),
        });
      } catch (error) {
        console.error("Course dashboard error:", error);
        setCourseError(
          id
            ? "Gagal mengambil data progres pembelajaran."
            : "Failed to load learning progress."
        );
        setCourseStats(initialStats);
      } finally {
        setCourseLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    let active = true;

    const refreshForUser = async (userId: string | null, email: string | null) => {
      setUserEmail(email);

      await Promise.all([
        loadCourseDashboard(userId),
        loadGamification(userId),
      ]);

      if (!active) return;

      if (userId) {
        await loadQuizHistory(userId);
      } else {
        setResults([]);
        setHistoryError("");
        setLoading(false);
      }
    };

    const initialize = async () => {
      const { data, error } = await supabase.auth.getSession();
      if (!active) return;

      if (error) console.error("Session error:", error.message);

      const user = data.session?.user;
      await refreshForUser(user?.id ?? null, user?.email ?? null);
    };

    void initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const user = session?.user;
      void refreshForUser(user?.id ?? null, user?.email ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [language, loadCourseDashboard, loadGamification, loadQuizHistory]);

  async function handleLogout() {
    setLogoutLoading(true);
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      setLogoutLoading(false);
      return;
    }

    setUserEmail(null);
    setResults([]);
    setCourseStats(initialStats);
    setLearningStats(initialLearningStats);
    setActiveStudyDays(0);
    setLogoutLoading(false);
  }

  const totalQuizzes = results.length;

  const averageScore =
    totalQuizzes > 0
      ? Math.round(
          results.reduce(
            (sum, item) =>
              sum +
              (item.total_questions > 0
                ? (item.score / item.total_questions) * 100
                : 0),
            0
          ) / totalQuizzes
        )
      : 0;

  const studyDays = useMemo(
    () =>
      new Set(
        results.map((item) =>
          new Date(item.completed_at).toDateString()
        )
      ).size,
    [results]
  );

  const currentLevel = Math.floor(learningStats.total_xp / 100) + 1;
  const currentLevelXP = learningStats.total_xp % 100;
  const remainingXP = 100 - currentLevelXP;
  const overallCompleted = Object.values(courseStats).reduce(
    (sum, value) => sum + value,
    0
  );
  const overallTotal = Object.values(courseTotals).reduce(
    (sum, value) => sum + value,
    0
  );

  const courses = [
    {
      key: "hiragana" as const,
      title: "Hiragana",
      subtitle: id ? "Kenali karakter dasar Jepang" : "Learn basic Japanese characters",
      href: "/hiragana",
    },
    {
      key: "katakana" as const,
      title: "Katakana",
      subtitle: id ? "Baca kata serapan Jepang" : "Read Japanese loanwords",
      href: "/katakana",
    },
    {
      key: "kanji" as const,
      title: "Kanji",
      subtitle: id ? "Pahami karakter Kanji" : "Understand Japanese Kanji",
      href: "/kanji",
    },
    {
      key: "grammar" as const,
      title: "Grammar",
      subtitle: id ? "Bangun pola kalimat Jepang" : "Build Japanese sentence patterns",
      href: "/grammar",
    },
    {
      key: "listening" as const,
      title: "Listening",
      subtitle: id ? "Latih kemampuan mendengarkan bahasa Jepang" : "Practice Japanese listening comprehension",
      href: "/listening",
    },
  ];

  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f7ff] text-slate-800">
      <header className="sticky top-0 z-30 border-b border-violet-100/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/" className="group shrink-0">
            <span className="text-2xl font-black tracking-tight text-violet-700 sm:text-3xl">
              NIHORA<span className="text-pink-500">.</span>
            </span>
            <span className="block text-[9px] font-bold tracking-[0.24em] text-slate-400">
              YOUR JAPANESE JOURNEY
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {userEmail ? (
              <>
                <span className="hidden max-w-[190px] truncate rounded-full bg-violet-50 px-3 py-2 text-xs font-medium text-violet-700 md:block">
                  {userEmail}
                </span>
                <button
                  onClick={handleLogout}
                  disabled={logoutLoading}
                  className="rounded-full border border-pink-200 px-3 py-2 text-xs font-bold text-pink-700 transition hover:bg-pink-50 disabled:opacity-60 sm:px-4"
                >
                  {logoutLoading ? (id ? "Keluar..." : "Signing out...") : "Logout"}
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="rounded-full bg-violet-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-violet-700 sm:px-4"
              >
                {id ? "Daftar / Login" : "Sign in"}
              </Link>
            )}

            <button
              onClick={() => setLanguage(id ? "en" : "id")}
              className="rounded-full border border-violet-200 bg-white px-3 py-2 text-xs font-bold text-violet-700 transition hover:bg-violet-50"
              aria-label="Change language"
            >
              {id ? "ID | EN" : "EN | ID"}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-9 lg:px-8">
        {/* HERO */}
        <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-violet-700 via-purple-600 to-pink-500 px-6 py-9 text-white shadow-xl shadow-violet-200/70 sm:px-10 sm:py-12 lg:px-14">
          <div className="absolute -right-16 -top-20 -z-10 h-64 w-64 rounded-full bg-yellow-300/20 blur-2xl" />
          <div className="absolute -bottom-24 right-1/4 -z-10 h-64 w-64 rounded-full bg-cyan-300/20 blur-2xl" />
          <div className="grid items-center gap-8 lg:grid-cols-[1.35fr_0.65fr]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-[10px] font-extrabold tracking-[0.2em] text-white/90">
                <span className="h-2 w-2 rounded-full bg-yellow-300" />
                {id ? "SELAMAT DATANG DI NIHORA" : "WELCOME TO NIHORA"}
              </span>
              <h1 className="mt-5 max-w-2xl text-3xl font-black leading-tight sm:text-4xl lg:text-5xl">
                {id
                  ? "Sedikit demi sedikit, semakin dekat dengan bahasa Jepang."
                  : "Small steps today, closer to Japanese fluency tomorrow."}
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-7 text-white/85 sm:text-base">
                {id
                  ? "Belajar Hiragana, Katakana, Kanji, dan Grammar dengan jalur belajar yang terarah dan menyenangkan."
                  : "Learn Hiragana, Katakana, Kanji, and grammar through a structured and enjoyable learning path."}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/hiragana"
                  className="rounded-xl bg-yellow-300 px-5 py-3 text-sm font-extrabold text-violet-950 shadow-lg shadow-violet-950/10 transition hover:-translate-y-0.5 hover:bg-yellow-200"
                >
                  {id ? "Mulai Belajar" : "Start Learning"} <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/quiz"
                  className="rounded-xl border border-white/35 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20"
                >
                  {id ? "Coba Kuis" : "Try a Quiz"}
                </Link>
              </div>
            </div>

            <div className="mx-auto w-full max-w-xs">
              <div className="relative rounded-[2rem] border border-white/30 bg-white/15 p-5 shadow-2xl backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white/80">NIHORA DAILY</span>
                  <span className="rounded-full bg-yellow-300 px-2.5 py-1 text-[10px] font-black text-violet-950">
                    {id ? "BELAJAR" : "LEARN"}
                  </span>
                </div>
                <div className="py-7 text-center">
                  <div className="text-7xl font-black leading-none">日本語</div>
                  <p className="mt-3 text-sm font-semibold text-white/85">
                    {id ? "Bahasa Jepang dimulai dari sini" : "Your Japanese journey starts here"}
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ["あ", "HIRA"],
                    ["ア", "KATA"],
                    ["漢", "KANJI"],
                  ].map(([symbol, label]) => (
                    <div key={label} className="rounded-xl bg-white/15 py-3 text-center">
                      <div className="text-2xl font-black">{symbol}</div>
                      <div className="mt-1 text-[9px] font-extrabold tracking-wider text-white/75">{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* LEARNING OVERVIEW */}
        <section className="mt-9">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-black tracking-[0.2em] text-violet-600">
                {id ? "DASHBOARD BELAJAR" : "LEARNING DASHBOARD"}
              </p>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900">
                {id ? "Perjalanan belajarmu" : "Your learning journey"}
              </h2>
            </div>
            <span className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-500 shadow-sm ring-1 ring-slate-100">
              {id ? "Terus bertumbuh ✨" : "Keep growing ✨"}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-pink-100 bg-gradient-to-br from-pink-50 to-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-600">{id ? "Hari aktif belajar" : "Study activity days"}</span>
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-pink-100 text-xl">📅</span>
              </div>
              <p className="mt-4 text-3xl font-black text-pink-600">{loading ? "..." : studyDays}</p>
              <p className="mt-1 text-xs text-slate-500">{id ? "Hari dengan kuis tersimpan" : "Days with saved quizzes"}</p>
            </div>

            <div className="rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 to-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-600">{id ? "Kuis diselesaikan" : "Quizzes completed"}</span>
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-100 text-xl">📝</span>
              </div>
              <p className="mt-4 text-3xl font-black text-sky-600">{loading ? "..." : totalQuizzes}</p>
              <p className="mt-1 text-xs text-slate-500">{id ? "Riwayat 10 kuis terakhir" : "Latest 10 quiz records"}</p>
            </div>

            <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-600">{id ? "Rata-rata nilai" : "Average score"}</span>
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-100 text-xl">🏆</span>
              </div>
              <p className="mt-4 text-3xl font-black text-amber-600">{loading ? "..." : `${averageScore}%`}</p>
              <p className="mt-1 text-xs text-slate-500">{id ? "Dari kuis yang tercatat" : "Across recorded quizzes"}</p>
            </div>
          </div>
        </section>

        {/* REWARDS */}
        <section className="mt-10">
          <div className="mb-5">
            <p className="text-xs font-black tracking-[0.2em] text-violet-600">NIHORA REWARDS</p>
            <h2 className="mt-1 text-2xl font-black text-slate-900">
              {id ? "XP dan pencapaianmu" : "Your XP and achievements"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {id ? "Setiap sesi belajar membawamu selangkah lebih maju." : "Every study session takes you one step forward."}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 p-5 text-white shadow-lg shadow-violet-200">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white/85">Total XP</span>
                <span className="text-2xl">⚡</span>
              </div>
              <p className="mt-4 text-3xl font-black">{gamificationLoading ? "..." : learningStats.total_xp.toLocaleString()}</p>
              <p className="mt-1 text-xs text-white/75">{id ? "Total poin pengalaman" : "Total experience points"}</p>
            </div>

            <div className="rounded-2xl border border-orange-100 bg-gradient-to-br from-orange-50 to-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-600">Daily Streak</span>
                <span className="text-2xl">🔥</span>
              </div>
              <p className="mt-4 text-3xl font-black text-orange-500">
                {gamificationLoading ? "..." : learningStats.current_streak}
                {!gamificationLoading && <span className="ml-2 text-sm font-bold">{id ? "hari" : "days"}</span>}
              </p>
              <p className="mt-1 text-xs text-slate-500">{id ? "Hari belajar berturut-turut" : "Consecutive study days"}</p>
            </div>

            <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-600">{id ? "Rekor streak" : "Longest streak"}</span>
                <span className="text-2xl">🏅</span>
              </div>
              <p className="mt-4 text-3xl font-black text-amber-600">{gamificationLoading ? "..." : learningStats.longest_streak}</p>
              <p className="mt-1 text-xs text-slate-500">{id ? "Rekor hari belajar" : "Personal study record"}</p>
            </div>

            <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 to-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-600">NIHORA Level</span>
                <span className="text-2xl">🎖️</span>
              </div>
              <p className="mt-4 text-3xl font-black text-teal-600">{gamificationLoading ? "..." : `LV. ${currentLevel}`}</p>
              <p className="mt-1 text-xs text-slate-500">{id ? "Level pembelajaranmu" : "Your learning level"}</p>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-violet-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-lg font-black text-slate-900">{id ? `Level ${currentLevel}` : `Level ${currentLevel}`}</p>
                <p className="mt-1 text-sm text-slate-500">{id ? "Perjalanan menuju level berikutnya" : "Progress toward your next level"}</p>
              </div>
              <span className="rounded-full bg-violet-50 px-3 py-1.5 text-sm font-black text-violet-700">
                {gamificationLoading ? "..." : `${currentLevelXP} / 100 XP`}
              </span>
            </div>
            <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 via-pink-500 to-amber-400 transition-all duration-700"
                style={{ width: gamificationLoading ? "0%" : `${currentLevelXP}%` }}
              />
            </div>
            <p className="mt-3 text-xs text-slate-500">
              {gamificationLoading
                ? id ? "Memuat..." : "Loading..."
                : id
                  ? `Kumpulkan ${remainingXP} XP lagi untuk mencapai level ${currentLevel + 1}.`
                  : `Earn ${remainingXP} more XP to reach level ${currentLevel + 1}.`}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-100 bg-gradient-to-r from-cyan-50 to-white p-5">
            <div>
              <p className="font-black text-slate-900">{id ? "Aktivitas belajarmu" : "Your study activity"}</p>
              <p className="mt-1 text-sm text-slate-500">{id ? "Jumlah hari dengan aktivitas yang tercatat." : "Number of days with recorded study activity."}</p>
            </div>
            <div className="rounded-xl bg-cyan-100 px-4 py-2 text-right">
              <p className="text-2xl font-black text-cyan-700">{gamificationLoading ? "..." : activeStudyDays}</p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-700">{id ? "hari aktif" : "active days"}</p>
            </div>
          </div>
        </section>

        {/* JAPANESE INPUT TOOLS */}
        <section className="mt-10">
          <div className="mb-5">
            <p className="text-xs font-black tracking-[0.2em] text-violet-600">
              JAPANESE INPUT TOOLS
            </p>
            <h2 className="mt-1 text-2xl font-black text-slate-900">
              {id ? "Peralatan mengetik bahasa Jepang" : "Japanese typing tools"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {id
                ? "Latih kemampuan mengetik Hiragana, Katakana, Romaji, dan Kanji."
                : "Practice typing Hiragana, Katakana, Romaji, and Kanji."}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">

            {/* JAPANESE KEYBOARD */}
            <article className="group overflow-hidden rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 via-white to-pink-50 p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg">
              <div className="flex items-start justify-between gap-3">
                <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-500 text-3xl font-black text-white shadow-md">
                  あ
                </div>
                <span className="rounded-full bg-green-100 px-3 py-1 text-[10px] font-black text-green-700">
                  AVAILABLE
                </span>
              </div>

              <h3 className="mt-5 text-xl font-black text-slate-900">
                Japanese Keyboard
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                {id
                  ? "Keyboard virtual untuk berlatih mengetik Hiragana dan Katakana, mengubah Romaji, serta menggunakan karakter Jepang."
                  : "A virtual keyboard to practice Hiragana, Katakana, Romaji conversion, and Japanese characters."}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {["Hiragana", "Katakana", "Romaji"].map((item) => (
                  <span key={item} className="rounded-lg bg-violet-100 px-3 py-1.5 text-xs font-bold text-violet-700">
                    {item}
                  </span>
                ))}
              </div>

              <Link
                href="/keyboard"
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-violet-700"
              >
                {id ? "Buka Japanese Keyboard" : "Open Japanese Keyboard"}
                <span aria-hidden="true">→</span>
              </Link>
            </article>

            {/* JAPANESE IME */}
            <article className="group overflow-hidden rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 via-white to-indigo-50 p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg">
              <div className="flex items-start justify-between gap-3">
                <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-sky-600 to-indigo-500 text-2xl font-black text-white shadow-md">
                  日本
                </div>
                <span className="rounded-full bg-green-100 px-3 py-1 text-[10px] font-black text-green-700">
                  AVAILABLE
                </span>
              </div>

              <h3 className="mt-5 text-xl font-black text-slate-900">
                Japanese IME
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                {id
                  ? "Simulasi Japanese Input Method Editor untuk mengetik Romaji dan mengubahnya menjadi tulisan Jepang."
                  : "A Japanese Input Method Editor simulation to type Romaji and convert it into Japanese writing."}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {["Romaji Input", "Hiragana", "Kanji"].map((item) => (
                  <span key={item} className="rounded-lg bg-sky-100 px-3 py-1.5 text-xs font-bold text-sky-700">
                    {item}
                  </span>
                ))}
              </div>

              <Link
                href="/keyboard-ime"
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-sky-700"
              >
                {id ? "Buka Japanese IME" : "Open Japanese IME"}
                <span aria-hidden="true">→</span>
              </Link>
            </article>

          </div>
        </section>
        {/* COURSES */}
        <section className="mt-10">
          <div className="mb-5">
            <p className="text-xs font-black tracking-[0.2em] text-violet-600">{id ? "KURIKULUM NIHORA" : "NIHORA CURRICULUM"}</p>
            <h2 className="mt-1 text-2xl font-black text-slate-900">{id ? "Pilih materi belajarmu" : "Choose your learning topic"}</h2>
            <p className="mt-1 text-sm text-slate-500">{id ? "Pilih satu materi dan lanjutkan progresmu." : "Choose a topic and keep making progress."}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {courses.map((course) => {
              const style = courseStyles[course.key];
              const completed = courseStats[course.key];
              const total = courseTotals[course.key];
              const progress = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;

              return (
                <article
                  key={course.key}
                  className={`overflow-hidden rounded-2xl border border-white bg-gradient-to-br ${style.shell} p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className={`grid h-14 w-14 place-items-center rounded-2xl ${style.iconBg} text-2xl font-black text-white shadow-md`}>
                      {style.icon}
                    </div>
                    <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wider ${style.tag}`}>
                      {id ? "Kursus" : "Course"}
                    </span>
                  </div>
                  <h3 className="mt-5 text-xl font-black text-slate-900">{course.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{course.subtitle}</p>

                  <div className="mt-5">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-600">{id ? "Progres belajar" : "Learning progress"}</span>
                      <span className="font-black text-slate-800">{courseLoading ? "..." : `${progress}%`}</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-white/80">
                      <div className={`h-full rounded-full ${style.bar} transition-all duration-500`} style={{ width: `${courseLoading ? 0 : progress}%` }} />
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      {courseLoading ? id ? "Memuat..." : "Loading..." : `${completed} / ${total} ${id ? "pelajaran selesai" : "lessons completed"}`}
                    </p>
                  </div>

                  <Link href={course.href} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-slate-800 shadow-sm transition hover:shadow-md">
                    {id ? "Pelajari sekarang" : "Study now"} <span aria-hidden="true">→</span>
                  </Link>
                </article>
              );
            })}
          </div>
          {courseError && <p className="mt-4 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{courseError}</p>}
        </section>

        {/* LEARNING SUMMARY */}
        <section className="mt-6 rounded-2xl border border-violet-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-black tracking-[0.18em] text-violet-600">{id ? "RINGKASAN PEMBELAJARAN" : "LEARNING SUMMARY"}</p>
              <h2 className="mt-1 text-lg font-black text-slate-900">{id ? "Total materi yang sudah diselesaikan" : "Total completed lessons"}</h2>
            </div>
            <p className="text-3xl font-black text-violet-700">
              {courseLoading ? "..." : overallCompleted}
              <span className="ml-1 text-base font-bold text-slate-400">/ {overallTotal}</span>
            </p>
          </div>
          <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-gradient-to-r from-violet-500 via-pink-500 to-cyan-400" style={{ width: `${!courseLoading && overallTotal > 0 ? Math.min(100, (overallCompleted / overallTotal) * 100) : 0}%` }} />
          </div>
        </section>

        {/* TEST CENTERS */}
        <section className="mt-10 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl bg-gradient-to-br from-pink-500 to-rose-500 p-6 text-white shadow-lg shadow-pink-200">
            <p className="text-[10px] font-black tracking-[0.2em] text-white/80">NIHORA TEST CENTER</p>
            <h2 className="mt-2 text-2xl font-black">{id ? "Ujian JLPT N5" : "JLPT N5 Examination"}</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-white/85">{id ? "Uji kemampuan bahasa Jepang dan lihat hasil belajarmu." : "Test your Japanese skills and review your results."}</p>
            <Link href="/quiz" className="mt-5 inline-flex rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-pink-700 transition hover:bg-pink-50">
              {id ? "Mulai kuis" : "Start quiz"} →
            </Link>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-sky-600 to-indigo-600 p-6 text-white shadow-lg shadow-sky-200">
            <p className="text-[10px] font-black tracking-[0.2em] text-white/80">KANJI TEST CENTER</p>
            <h2 className="mt-2 text-2xl font-black">{id ? "Ujian Kanji" : "Kanji Examination"}</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-white/85">{id ? "Uji kemampuan membaca dan memahami karakter Kanji Jepang." : "Test your Japanese Kanji reading and understanding skills."}</p>
            <Link href="/kanji/quiz" className="mt-5 inline-flex rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-indigo-700 transition hover:bg-indigo-50">
              {id ? "Mulai kuis Kanji" : "Start Kanji quiz"} →
            </Link>
          </div>
        </section>

        {/* QUIZ HISTORY */}
        <section className="mt-8 rounded-2xl border border-violet-100 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-black tracking-[0.18em] text-violet-600">{id ? "HASIL PEMBELAJARAN" : "LEARNING RESULTS"}</p>
              <h2 className="mt-1 text-xl font-black text-slate-900">{id ? "Riwayat hasil kuis" : "Quiz history"}</h2>
              <p className="mt-1 text-sm text-slate-500">{id ? "Pantau hasil ujian yang sudah kamu selesaikan." : "Track your completed examination results."}</p>
            </div>
            <Link href="/quiz" className="text-sm font-extrabold text-violet-700 hover:text-pink-600">{id ? "Buka kuis" : "Open quiz"} →</Link>
          </div>

          {!userEmail ? (
            <div className="mt-6 rounded-xl bg-violet-50 p-5 text-center">
              <p className="text-sm text-slate-600">{id ? "Login untuk melihat dan menyimpan riwayat hasil kuismu." : "Sign in to view and save your quiz history."}</p>
              <Link href="/login" className="mt-3 inline-flex rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-700">Login</Link>
            </div>
          ) : loading ? (
            <p className="mt-6 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">{id ? "Memuat riwayat kuis..." : "Loading quiz history..."}</p>
          ) : historyError ? (
            <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">{historyError}</p>
          ) : results.length === 0 ? (
            <p className="mt-6 rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">{id ? "Belum ada hasil kuis yang tersimpan." : "No saved quiz results yet."}</p>
          ) : (
            <div className="mt-6 space-y-3">
              {results.map((result) => {
                const scorePercent = result.total_questions > 0 ? Math.round((result.score / result.total_questions) * 100) : 0;
                return (
                  <div key={result.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-4 transition hover:border-violet-200 hover:bg-violet-50/40">
                    <div>
                      <p className="font-bold text-slate-800">{result.quiz_type === "kanji" ? "Kanji Quiz" : `JLPT ${result.jlpt_level}`}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {new Date(result.completed_at).toLocaleString(id ? "id-ID" : "en-US", { dateStyle: "medium", timeStyle: "short" })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-black text-violet-700">{result.score}/{result.total_questions}</p>
                      <p className="text-xs font-semibold text-slate-500">{scorePercent}% {id ? "Nilai" : "Score"}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* JLPT GOALS */}
        <section className="mt-8 rounded-2xl border border-violet-100 bg-white p-5 shadow-sm sm:p-7">
          <p className="text-xs font-black tracking-[0.2em] text-violet-600">{id ? "ROADMAP NIHORA" : "NIHORA ROADMAP"}</p>
          <h2 className="mt-1 text-xl font-black text-slate-900">{id ? "Target pembelajaran JLPT" : "JLPT learning goals"}</h2>
          <p className="mt-1 text-sm text-slate-500">{id ? "Tingkatkan kemampuanmu secara bertahap." : "Improve your Japanese step by step."}</p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {["N5", "N4", "N3", "N2", "N1"].map((level, index) => (
              <div key={level} className={`rounded-2xl p-4 text-center ${index === 0 ? "bg-gradient-to-br from-violet-600 to-pink-500 text-white shadow-md shadow-violet-200" : "bg-slate-50 text-slate-500"}`}>
                <p className="text-2xl font-black">{level}</p>
                <p className="mt-1 text-[11px] font-semibold">{index === 0 ? id ? "Pemula" : "Beginner" : id ? "Berikutnya" : "Upcoming"}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="py-10 text-center text-xs font-medium text-slate-400">
          © 2026 NIHORA. {id ? "Belajar Jepang dengan lebih baik." : "Learn Japanese better."}
        </footer>
      </div>
    </main>
  );
}
