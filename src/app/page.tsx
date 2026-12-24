"use client";

import { useState, useEffect } from "react";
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
};

type CourseTotals = {
  hiragana: number;
  katakana: number;
  kanji: number;
  grammar: number;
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
};

const initialTotals: CourseTotals = {
  hiragana: 0,
  katakana: 0,
  kanji: 0,
  grammar: 0,
};

const initialLearningStats: LearningStats = {
  total_xp: 0,
  current_streak: 0,
  longest_streak: 0,
  last_activity_date: null,
};

export default function Home() {
  const [language, setLanguage] = useState<"id" | "en">("id");
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const [results, setResults] = useState<QuizResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");

  const [courseStats, setCourseStats] =
    useState<CourseStats>(initialStats);

  const [courseTotals, setCourseTotals] =
    useState<CourseTotals>(initialTotals);

  const [courseLoading, setCourseLoading] = useState(true);
  const [courseError, setCourseError] = useState("");

  // GAMIFICATION STATES

  const [learningStats, setLearningStats] =
    useState<LearningStats>(initialLearningStats);

  const [activeStudyDays, setActiveStudyDays] = useState(0);

  const [gamificationLoading, setGamificationLoading] =
    useState(true);

  const id = language === "id";

  // ==========================================
  // LOAD QUIZ HISTORY
  // ==========================================

  async function loadQuizHistory(userId: string) {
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
  }

  // ==========================================
  // LOAD XP, STREAK & STUDY ACTIVITY
  // ==========================================

  async function loadGamification(userId: string | null) {
    setGamificationLoading(true);

    if (!userId) {
      setLearningStats(initialLearningStats);
      setActiveStudyDays(0);
      setGamificationLoading(false);
      return;
    }

    try {
      const [statsResponse, activityResponse] =
        await Promise.all([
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

      if (statsResponse.error) {
        throw statsResponse.error;
      }

      if (activityResponse.error) {
        throw activityResponse.error;
      }

      setLearningStats(
        statsResponse.data ?? initialLearningStats
      );

      const uniqueDays = new Set(
        (activityResponse.data ?? []).map(
          (item) => item.activity_date
        )
      );

      setActiveStudyDays(uniqueDays.size);
    } catch (error) {
      console.error("Gamification error:", error);

      setLearningStats(initialLearningStats);
      setActiveStudyDays(0);
    } finally {
      setGamificationLoading(false);
    }
  }

  // ==========================================
  // LOAD COURSE DASHBOARD
  // ==========================================

  async function loadCourseDashboard(userId: string | null) {
    setCourseLoading(true);
    setCourseError("");

    try {
      const [
        hiraganaCount,
        katakanaCount,
        kanjiCount,
        grammarCount,
      ] = await Promise.all([
        supabase
          .from("hiragana")
          .select("id", { count: "exact", head: true }),

        supabase
          .from("katakana")
          .select("id", { count: "exact", head: true }),

        supabase
          .from("kanji")
          .select("id", { count: "exact", head: true }),

        supabase
          .from("grammar")
          .select("id", { count: "exact", head: true }),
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
      });

      if (!userId) {
        setCourseStats(initialStats);
        return;
      }

      // PROGRESS HIRAGANA, KATAKANA, KANJI

      const { data: lessonData, error: lessonError } =
        await supabase
          .from("lesson_progress")
          .select("course, lesson_key, completed")
          .eq("user_id", userId)
          .eq("completed", true)
          .in("course", [
            "hiragana",
            "katakana",
            "kanji",
          ]);

      if (lessonError) {
        throw lessonError;
      }

      // PROGRESS GRAMMAR

      const { data: grammarData, error: grammarError } =
        await supabase
          .from("grammar_progress")
          .select("lesson_number, status")
          .eq("user_id", userId)
          .eq("status", "selesai");

      if (grammarError) {
        throw grammarError;
      }

      const uniqueLessons = (course: string) => {
        return new Set(
          (lessonData ?? [])
            .filter((item) => item.course === course)
            .map((item) => item.lesson_key)
        ).size;
      };

      const uniqueGrammar = new Set(
        (grammarData ?? []).map(
          (item) => item.lesson_number
        )
      ).size;

      setCourseStats({
        hiragana: uniqueLessons("hiragana"),
        katakana: uniqueLessons("katakana"),
        kanji: uniqueLessons("kanji"),
        grammar: uniqueGrammar,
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
  }

  // ==========================================
  // INITIALIZE AUTHENTICATION
  // ==========================================

  useEffect(() => {
    let active = true;

    async function initialize() {
      const { data, error } =
        await supabase.auth.getSession();

      if (!active) return;

      if (error) {
        console.error("Session error:", error.message);
      }

      const user = data.session?.user;

      setUserEmail(user?.email ?? null);

      await Promise.all([
        loadCourseDashboard(user?.id ?? null),
        loadGamification(user?.id ?? null),
      ]);

      if (!active) return;

      if (user) {
        await loadQuizHistory(user.id);
      } else {
        setResults([]);
        setLoading(false);
      }
    }

    initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return;

        const user = session?.user;

        setUserEmail(user?.email ?? null);

        loadCourseDashboard(user?.id ?? null);
        loadGamification(user?.id ?? null);

        if (user) {
          loadQuizHistory(user.id);
        } else {
          setResults([]);
          setLoading(false);
        }
      }
    );

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [language]);

  // ==========================================
  // LOGOUT
  // ==========================================

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
    } else {
      setUserEmail(null);
      setResults([]);
      setCourseStats(initialStats);
      setLearningStats(initialLearningStats);
      setActiveStudyDays(0);
    }
  }

  // ==========================================
  // QUIZ STATISTICS
  // ==========================================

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

  const studyDays = new Set(
    results.map((item) =>
      new Date(item.completed_at).toDateString()
    )
  ).size;

  // ==========================================
  // NIHORA LEVEL SYSTEM
  // ==========================================

  const currentLevel =
    Math.floor(learningStats.total_xp / 100) + 1;

  const currentLevelXP =
    learningStats.total_xp % 100;

  const levelProgress = currentLevelXP;

  const remainingXP = 100 - currentLevelXP;

  // ==========================================
  // COURSE DATA
  // ==========================================

  const courses = [
    {
      icon: "\u3042",
      title: "Hiragana",
      subtitle: id
        ? "Karakter dasar Jepang"
        : "Basic Japanese characters",
      href: "/hiragana",
      color: "bg-rose-100 text-rose-700",
      completed: courseStats.hiragana,
      total: courseTotals.hiragana,
    },
    {
      icon: "\u30A2",
      title: "Katakana",
      subtitle: id
        ? "Karakter dasar Jepang"
        : "Basic Japanese characters",
      href: "/katakana",
      color: "bg-orange-100 text-orange-700",
      completed: courseStats.katakana,
      total: courseTotals.katakana,
    },
    {
      icon: "\u6F22",
      title: "Kanji",
      subtitle: id
        ? "Karakter Kanji Jepang"
        : "Japanese Kanji characters",
      href: "/kanji",
      color: "bg-blue-100 text-blue-700",
      completed: courseStats.kanji,
      total: courseTotals.kanji,
    },
    {
      icon: "\u6587",
      title: "Grammar",
      subtitle: id
        ? "Pola kalimat Jepang"
        : "Japanese grammar",
      href: "/grammar",
      color: "bg-purple-100 text-purple-700",
      completed: courseStats.grammar,
      total: courseTotals.grammar,
    },
  ];

  // ==========================================
  // RENDER DASHBOARD
  // ==========================================

  return (
    <main className="min-h-screen bg-[#faf8f4] text-[#292522]">

      {/* HEADER */}

      <header className="sticky top-0 z-20 border-b border-[#eee7df] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-10">

          <Link href="/">
            <h1 className="text-3xl font-black text-[#a92335]">
              NIHORA<span className="text-[#292522]">.</span>
            </h1>

            <p className="text-[10px] tracking-[0.25em] text-gray-500">
              YOUR JAPANESE JOURNEY
            </p>
          </Link>

          <div className="flex items-center gap-2">

            {userEmail ? (
              <>
                <span className="hidden max-w-[180px] truncate text-sm text-gray-600 sm:block">
                  {userEmail}
                </span>

                <button
                  onClick={handleLogout}
                  className="rounded-full bg-[#972638] px-4 py-2 text-sm font-bold text-white hover:bg-[#7e1e2e]"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="rounded-full bg-[#972638] px-4 py-2 text-sm font-bold text-white hover:bg-[#7e1e2e]"
              >
                {id ? "Daftar / Login" : "Sign in"}
              </Link>
            )}

            <button
              onClick={() =>
                setLanguage(id ? "en" : "id")
              }
              className="rounded-full border border-gray-200 px-4 py-2 text-sm font-bold hover:bg-gray-50"
            >
              {id ? "ID | EN" : "EN | ID"}
            </button>

          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-9 md:px-10">

        {/* HERO */}

        <section className="rounded-[28px] bg-[#972638] p-8 text-white shadow-xl md:p-14">

          <p className="mb-5 text-xs font-bold tracking-[0.25em] text-rose-100">
            {id
              ? "SELAMAT DATANG DI NIHORA"
              : "WELCOME TO NIHORA"}
          </p>

          <h2 className="max-w-2xl text-4xl font-black leading-tight md:text-5xl">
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
            className="mt-8 inline-block rounded-xl bg-white px-7 py-3.5 font-bold text-[#972638] hover:bg-rose-50"
          >
            {id
              ? "Mulai Belajar \u2192"
              : "Start Learning \u2192"}
          </Link>

        </section>

        {/* DASHBOARD STATISTICS */}

        <section className="mt-11">

          <p className="text-xs font-bold tracking-[0.2em] text-[#a92335]">
            {id
              ? "DASHBOARD BELAJAR"
              : "LEARNING DASHBOARD"}
          </p>

          <h2 className="mb-6 mt-2 text-2xl font-black">
            {id
              ? "Perjalanan Belajarmu"
              : "Your Learning Journey"}
          </h2>

          <div className="grid gap-4 sm:grid-cols-3">

            {[
              {
                number: studyDays.toString(),
                label: id
                  ? "Hari aktif belajar (kuis)"
                  : "Quiz activity days",
              },
              {
                number: loading
                  ? "..."
                  : totalQuizzes.toString(),
                label: id
                  ? "Kuis diselesaikan"
                  : "Quizzes completed",
              },
              {
                number: loading
                  ? "..."
                  : `${averageScore}%`,
                label: id
                  ? "Rata-rata nilai kuis"
                  : "Average quiz score",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-[#eee7df] bg-white p-6 shadow-sm"
              >
                <p className="text-3xl font-black text-[#a92335]">
                  {item.number}
                </p>

                <p className="mt-2 text-sm text-gray-500">
                  {item.label}
                </p>
              </div>
            ))}

          </div>
        </section>

        {/* NIHORA GAMIFICATION */}

        <section className="mt-8">

          <div className="mb-5">

            <p className="text-xs font-bold tracking-[0.2em] text-[#a92335]">
              NIHORA REWARDS
            </p>

            <h2 className="mt-2 text-2xl font-black">
              {id
                ? "XP dan Pencapaianmu"
                : "Your XP and Achievements"}
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              {id
                ? "Terus belajar dan tingkatkan levelmu."
                : "Keep learning and increase your level."}
            </p>

          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

            {/* TOTAL XP */}

            <div className="rounded-2xl border border-[#eee7df] bg-white p-6 shadow-sm">

              <div className="flex items-center justify-between">

                <p className="text-sm font-semibold text-gray-500">
                  Total XP
                </p>

                <span className="text-2xl">⚡</span>

              </div>

              <p className="mt-3 text-3xl font-black text-[#a92335]">
                {gamificationLoading
                  ? "..."
                  : learningStats.total_xp.toLocaleString()}
              </p>

              <p className="mt-2 text-xs text-gray-500">
                {id
                  ? "Total poin pengalaman"
                  : "Total experience points"}
              </p>

            </div>

            {/* DAILY STREAK */}

            <div className="rounded-2xl border border-[#eee7df] bg-white p-6 shadow-sm">

              <div className="flex items-center justify-between">

                <p className="text-sm font-semibold text-gray-500">
                  Daily Streak
                </p>

                <span className="text-2xl">🔥</span>

              </div>

              <p className="mt-3 text-3xl font-black text-orange-500">
                {gamificationLoading
                  ? "..."
                  : learningStats.current_streak}
                {!gamificationLoading && (
                  <span className="ml-2 text-base font-bold">
                    {id ? "hari" : "days"}
                  </span>
                )}
              </p>

              <p className="mt-2 text-xs text-gray-500">
                {id
                  ? "Hari belajar berturut-turut"
                  : "Consecutive study days"}
              </p>

            </div>

            {/* LONGEST STREAK */}

            <div className="rounded-2xl border border-[#eee7df] bg-white p-6 shadow-sm">

              <div className="flex items-center justify-between">

                <p className="text-sm font-semibold text-gray-500">
                  {id ? "Rekor Streak" : "Longest Streak"}
                </p>

                <span className="text-2xl">🏆</span>

              </div>

              <p className="mt-3 text-3xl font-black text-[#a92335]">
                {gamificationLoading
                  ? "..."
                  : learningStats.longest_streak}
              </p>

              <p className="mt-2 text-xs text-gray-500">
                {id
                  ? "Rekor hari belajar"
                  : "Personal study record"}
              </p>

            </div>

            {/* NIHORA LEVEL */}

            <div className="rounded-2xl border border-[#eee7df] bg-white p-6 shadow-sm">

              <div className="flex items-center justify-between">

                <p className="text-sm font-semibold text-gray-500">
                  Level NIHORA
                </p>

                <span className="text-2xl">🎖️</span>

              </div>

              <p className="mt-3 text-3xl font-black text-[#a92335]">
                {gamificationLoading
                  ? "..."
                  : `LV. ${currentLevel}`}
              </p>

              <p className="mt-2 text-xs text-gray-500">
                {id
                  ? "Level pembelajaranmu"
                  : "Your learning level"}
              </p>

            </div>

          </div>

          {/* LEVEL PROGRESS */}

          <div className="mt-5 rounded-2xl border border-[#eee7df] bg-white p-6 shadow-sm">

            <div className="flex flex-wrap items-center justify-between gap-3">

              <div>

                <p className="text-lg font-black">
                  {id
                    ? `Level ${currentLevel}`
                    : `Level ${currentLevel}`}
                </p>

                <p className="mt-1 text-sm text-gray-500">
                  {id
                    ? "Perjalanan menuju level berikutnya"
                    : "Progress toward your next level"}
                </p>

              </div>

              <p className="font-bold text-[#a92335]">
                {gamificationLoading
                  ? "..."
                  : `${currentLevelXP} / 100 XP`}
              </p>

            </div>

            <div className="mt-5 h-3 overflow-hidden rounded-full bg-gray-100">

              <div
                className="h-full rounded-full bg-[#a92335] transition-all duration-700"
                style={{
                  width: gamificationLoading
                    ? "0%"
                    : `${levelProgress}%`,
                }}
              />

            </div>

            <p className="mt-3 text-xs text-gray-500">
              {gamificationLoading
                ? id
                  ? "Memuat..."
                  : "Loading..."
                : id
                  ? `Kumpulkan ${remainingXP} XP lagi untuk mencapai level ${currentLevel + 1}.`
                  : `Earn ${remainingXP} more XP to reach level ${currentLevel + 1}.`}
            </p>

          </div>

          {/* STUDY ACTIVITY */}

          <div className="mt-5 rounded-2xl border border-[#eee7df] bg-white p-6 shadow-sm">

            <div className="flex items-center justify-between">

              <div>

                <h3 className="text-lg font-black">
                  {id
                    ? "Aktivitas Belajarmu"
                    : "Your Study Activity"}
                </h3>

                <p className="mt-2 text-sm text-gray-500">
                  {id
                    ? "Jumlah hari dengan aktivitas belajar yang tercatat."
                    : "Number of days with recorded study activity."}
                </p>

              </div>

              <span className="text-3xl">📚</span>

            </div>

            <p className="mt-5 text-3xl font-black text-[#a92335]">

              {gamificationLoading
                ? "..."
                : activeStudyDays}

              <span className="ml-2 text-sm font-medium text-gray-500">
                {id ? "hari aktif" : "active days"}
              </span>

            </p>

          </div>

        </section>

        {/* COURSES */}

        <section className="mt-12">

          <p className="text-xs font-bold tracking-[0.2em] text-[#a92335]">
            {id
              ? "KURIKULUM NIHORA"
              : "NIHORA CURRICULUM"}
          </p>

          <h2 className="mb-6 mt-2 text-2xl font-black">
            {id
              ? "Pilih Materi Belajarmu"
              : "Choose Your Learning Topic"}
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">

            {courses.map((course) => (
              <div
                key={course.title}
                className="rounded-2xl border border-[#eee7df] bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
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

                {/* PROGRESS */}

                <div className="mt-5">

                  <div className="mb-2 flex justify-between text-sm">

                    <span className="font-semibold text-gray-600">
                      {id
                        ? "Progres belajar"
                        : "Learning progress"}
                    </span>

                    <span className="font-bold text-[#a92335]">
                      {courseLoading
                        ? "..."
                        : `${
                            course.total > 0
                              ? Math.round(
                                  (course.completed /
                                    course.total) *
                                    100
                                )
                              : 0
                          }%`}
                    </span>

                  </div>

                  <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">

                    <div
                      className="h-full rounded-full bg-[#a92335] transition-all duration-500"
                      style={{
                        width: `${
                          course.total > 0
                            ? Math.min(
                                100,
                                (course.completed /
                                  course.total) *
                                  100
                              )
                            : 0
                        }%`,
                      }}
                    />

                  </div>

                  <p className="mt-2 text-xs text-gray-500">
                    {courseLoading
                      ? id
                        ? "Memuat..."
                        : "Loading..."
                      : `${course.completed} / ${course.total} ${
                          id
                            ? "pelajaran selesai"
                            : "lessons completed"
                        }`}
                  </p>

                </div>

                <Link
                  href={course.href}
                  className="mt-5 inline-block font-bold text-[#a92335] hover:underline"
                >
                  {id
                    ? "Pelajari \u2192"
                    : "Study now \u2192"}
                </Link>

              </div>
            ))}

          </div>
        </section>

        {/* COURSE ERROR */}

        {courseError && (
          <p className="mt-5 text-sm text-red-600">
            {courseError}
          </p>
        )}

        {/* LEARNING SUMMARY */}

        <section className="mt-8 rounded-2xl border border-[#eee7df] bg-white p-6 shadow-sm">

          <h2 className="text-xl font-black">
            {id
              ? "Ringkasan Pembelajaran"
              : "Learning Summary"}
          </h2>

          <p className="mt-3 text-3xl font-black text-[#a92335]">

            {courseLoading
              ? "..."
              : Object.values(courseStats).reduce(
                  (sum, value) => sum + value,
                  0
                )}

            <span className="text-base font-medium text-gray-500">
              {" "} / {
                Object.values(courseTotals).reduce(
                  (sum, value) => sum + value,
                  0
                )
              }{" "}
              {id
                ? "pelajaran selesai"
                : "lessons completed"}
            </span>

          </p>
        </section>

        {/* JLPT TEST CENTER */}

        <section className="mt-12 rounded-2xl bg-[#972638] p-7 text-white shadow-lg">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div>

              <p className="text-xs font-bold tracking-[0.2em] text-rose-100">
                NIHORA TEST CENTER
              </p>

              <h2 className="mt-2 text-2xl font-black">
                {id
                  ? "Ujian JLPT N5"
                  : "JLPT N5 Examination"}
              </h2>

              <p className="mt-2 text-sm text-rose-100">
                {id
                  ? "Uji kemampuan bahasa Jepang dan lihat hasil belajarmu."
                  : "Test your Japanese skills and review your results."}
              </p>

            </div>

            <Link
              href="/quiz"
              className="rounded-xl bg-white px-7 py-3 font-bold text-[#972638] hover:bg-rose-50"
            >
              {id
                ? "Mulai Kuis \u2192"
                : "Start Quiz \u2192"}
            </Link>

          </div>
        </section>

        {/* KANJI TEST CENTER */}

        <section className="mt-8 rounded-2xl bg-[#243f70] p-7 text-white shadow-lg">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div>

              <p className="text-xs font-bold tracking-[0.2em] text-blue-100">
                KANJI TEST CENTER
              </p>

              <h2 className="mt-2 text-2xl font-black">
                {id
                  ? "Ujian Kanji"
                  : "Kanji Examination"}
              </h2>

              <p className="mt-2 text-sm text-blue-100">
                {id
                  ? "Uji kemampuan membaca dan memahami karakter Kanji Jepang."
                  : "Test your Japanese Kanji reading and understanding skills."}
              </p>

            </div>

            <Link
              href="/kanji/quiz"
              className="rounded-xl bg-white px-7 py-3 font-bold text-[#243f70] hover:bg-blue-50"
            >
              {id
                ? "Mulai Quiz Kanji \u2192"
                : "Start Kanji Quiz \u2192"}
            </Link>

          </div>
        </section>

        {/* QUIZ HISTORY */}

        <section className="mt-8 rounded-2xl border border-[#eee7df] bg-white p-7 shadow-sm">

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div>

              <h2 className="text-xl font-black">
                {id
                  ? "Riwayat Hasil Kuis"
                  : "Quiz History"}
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                {id
                  ? "Pantau hasil ujian yang sudah kamu selesaikan."
                  : "Track your completed examination results."}
              </p>

            </div>

            <Link
              href="/quiz"
              className="font-bold text-[#a92335] hover:underline"
            >
              {id
                ? "Buka Kuis \u2192"
                : "Open Quiz \u2192"}
            </Link>

          </div>

          {!userEmail ? (

            <div className="mt-6 rounded-xl bg-[#faf8f4] p-5 text-center">

              <p className="text-sm text-gray-600">
                {id
                  ? "Login untuk melihat dan menyimpan riwayat hasil kuismu."
                  : "Sign in to view and save your quiz history."}
              </p>

              <Link
                href="/login"
                className="mt-3 inline-block rounded-lg bg-[#972638] px-5 py-2 font-bold text-white"
              >
                Login
              </Link>

            </div>

          ) : loading ? (

            <p className="mt-6 text-sm text-gray-500">
              {id
                ? "Memuat riwayat kuis..."
                : "Loading quiz history..."}
            </p>

          ) : historyError ? (

            <p className="mt-6 text-sm text-red-600">
              {historyError}
            </p>

          ) : results.length === 0 ? (

            <p className="mt-6 rounded-xl bg-[#faf8f4] p-5 text-center text-sm text-gray-500">
              {id
                ? "Belum ada hasil kuis yang tersimpan."
                : "No saved quiz results yet."}
            </p>

          ) : (

            <div className="mt-6 space-y-3">

              {results.map((result) => (

                <div
                  key={result.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#eee7df] p-4"
                >

                  <div>

                    <p className="font-bold">
                      {result.quiz_type === "kanji"
                        ? "Kanji Quiz"
                        : `JLPT ${result.jlpt_level}`}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {new Date(
                        result.completed_at
                      ).toLocaleString(
                        id ? "id-ID" : "en-US",
                        {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }
                      )}
                    </p>

                  </div>

                  <div className="text-right">

                    <p className="text-xl font-black text-[#a92335]">
                      {result.score}/
                      {result.total_questions}
                    </p>

                    <p className="text-xs text-gray-500">
                      {result.total_questions > 0
                        ? Math.round(
                            (result.score /
                              result.total_questions) *
                              100
                          )
                        : 0}
                      % {id ? "Nilai" : "Score"}
                    </p>

                  </div>

                </div>

              ))}

            </div>

          )}

        </section>

        {/* JLPT LEARNING GOALS */}

        <section className="mt-12 rounded-2xl border border-[#eee7df] bg-white p-7">

          <h2 className="text-xl font-black">
            {id
              ? "Target Pembelajaran JLPT"
              : "JLPT Learning Goals"}
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            {id
              ? "Tingkatkan kemampuanmu secara bertahap."
              : "Improve your Japanese step by step."}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-5">

            {["N5", "N4", "N3", "N2", "N1"].map(
              (level, index) => (

                <div
                  key={level}
                  className={`rounded-xl p-4 text-center ${
                    index === 0
                      ? "bg-[#972638] text-white"
                      : "bg-[#f5f2ed] text-gray-500"
                  }`}
                >

                  <p className="text-2xl font-black">
                    {level}
                  </p>

                  <p className="mt-1 text-xs">
                    {index === 0
                      ? id
                        ? "Pemula"
                        : "Beginner"
                      : id
                        ? "Berikutnya"
                        : "Upcoming"}
                  </p>

                </div>

              )
            )}

          </div>
        </section>

        {/* FOOTER */}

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