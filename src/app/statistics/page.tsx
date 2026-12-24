
"use client";

import { useEffect, useState } from "react";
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

type StudyActivity = {
  activity_date: string;
  minutes_studied: number;
};

type LessonProgress = {
  course: string;
  completed: boolean;
};

type LearningStats = {
  total_xp: number;
  current_streak: number;
  longest_streak: number;
  last_activity_date: string | null;
};

type CourseStat = {
  name: string;
  completed: number;
  total: number;
  icon: string;
};

const emptyLearningStats: LearningStats = {
  total_xp: 0,
  current_streak: 0,
  longest_streak: 0,
  last_activity_date: null,
};

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StatCard({
  title,
  value,
  icon,
  description,
}: {
  title: string;
  value: string | number;
  icon: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <span className="text-2xl">{icon}</span>
      </div>

      <p className="text-3xl font-bold text-white">{value}</p>

      <p className="mt-2 text-xs text-slate-500">
        {description}
      </p>
    </div>
  );
}

export default function StatisticsPage() {
  const [quizzes, setQuizzes] = useState<QuizResult[]>([]);
  const [activities, setActivities] = useState<StudyActivity[]>([]);
  const [courses, setCourses] = useState<CourseStat[]>([]);
  const [learning, setLearning] =
    useState<LearningStats>(emptyLearningStats);

  const [vocabulary, setVocabulary] = useState(0);
  const [totalLessons, setTotalLessons] = useState(0);
  const [totalStudyMinutes, setTotalStudyMinutes] = useState(0);

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function loadStatistics() {
      try {
        setLoading(true);
        setErrorMessage("");

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) throw userError;

        if (!user) {
          setErrorMessage(
            "Silakan login untuk melihat statistik belajar."
          );
          return;
        }

        const [
          quizRes,
          lessonRes,
          vocabularyRes,
          activityRes,
          learningRes,
          hiraganaRes,
          katakanaRes,
          kanjiRes,
          grammarRes,
        ] = await Promise.all([
          supabase
            .from("quiz_results")
            .select(
              "id,jlpt_level,score,total_questions,completed_at,quiz_type"
            )
            .eq("user_id", user.id)
            .order("completed_at", { ascending: false }),

          supabase
            .from("lesson_progress")
            .select("course,completed")
            .eq("user_id", user.id),

          supabase
            .from("vocabulary_progress")
            .select("id")
            .eq("user_id", user.id)
            .eq("mastered", true),

          supabase
            .from("study_activity")
            .select("activity_date,minutes_studied")
            .eq("user_id", user.id)
            .order("activity_date", { ascending: true }),

          supabase
            .from("user_learning_stats")
            .select(
              "total_xp,current_streak,longest_streak,last_activity_date"
            )
            .eq("user_id", user.id)
            .maybeSingle(),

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

        const responses = [
          quizRes,
          lessonRes,
          vocabularyRes,
          activityRes,
          learningRes,
          hiraganaRes,
          katakanaRes,
          kanjiRes,
          grammarRes,
        ];

        const failedResponse = responses.find(
          (response) => response.error
        );

        if (failedResponse?.error) {
          throw failedResponse.error;
        }

        const quizData = (quizRes.data || []) as QuizResult[];
        const lessonData = (lessonRes.data || []) as LessonProgress[];
        const activityData = (activityRes.data || []) as StudyActivity[];

        const completedCount = (course: string) =>
          lessonData.filter(
            (item) =>
              item.course.toLowerCase() === course &&
              item.completed
          ).length;

        const courseStats: CourseStat[] = [
          {
            name: "Hiragana",
            completed: completedCount("hiragana"),
            total: hiraganaRes.count || 0,
            icon: "あ",
          },
          {
            name: "Katakana",
            completed: completedCount("katakana"),
            total: katakanaRes.count || 0,
            icon: "ア",
          },
          {
            name: "Kanji",
            completed: completedCount("kanji"),
            total: kanjiRes.count || 0,
            icon: "漢",
          },
          {
            name: "Grammar",
            completed: completedCount("grammar"),
            total: grammarRes.count || 0,
            icon: "文",
          },
        ];

        setQuizzes(quizData);
        setActivities(activityData);
        setCourses(courseStats);

        setVocabulary(vocabularyRes.data?.length || 0);

        setTotalLessons(
          lessonData.filter((item) => item.completed).length
        );

        setTotalStudyMinutes(
          activityData.reduce(
            (total, item) =>
              total + (item.minutes_studied || 0),
            0
          )
        );

        setLearning({
          ...emptyLearningStats,
          ...(learningRes.data || {}),
        });
      } catch (error) {
        console.error("Statistics error:", error);

        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Gagal mengambil statistik."
        );
      } finally {
        setLoading(false);
      }
    }

    loadStatistics();
  }, []);

  const percentages = quizzes.map((quiz) =>
    quiz.total_questions > 0
      ? Math.round(
          (quiz.score / quiz.total_questions) * 100
        )
      : 0
  );

  const averageScore =
    percentages.length > 0
      ? Math.round(
          percentages.reduce((sum, value) => sum + value, 0) /
            percentages.length
        )
      : 0;

  const highestScore =
    percentages.length > 0
      ? Math.max(...percentages)
      : 0;

  const lastSevenDays = Array.from(
    { length: 7 },
    (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));

      const key = dateKey(date);

      const activity = activities.find(
        (item) => item.activity_date === key
      );

      return {
        key,
        label: date.toLocaleDateString("id-ID", {
          weekday: "short",
        }),
        minutes: activity?.minutes_studied || 0,
      };
    }
  );

  const maxMinutes = Math.max(
    30,
    ...lastSevenDays.map((day) => day.minutes)
  );

  const recentQuizzes = [...quizzes]
    .slice(0, 10)
    .reverse();

  const totalCourseContent = courses.reduce(
    (sum, course) => sum + course.total,
    0
  );

  const totalCompletedCourses = courses.reduce(
    (sum, course) => sum + course.completed,
    0
  );

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <p className="text-slate-300">
          Memuat statistik NIHORA...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-8 text-white md:px-10">
      <div className="mx-auto max-w-6xl">

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold tracking-widest text-cyan-400">
              NIHORA LEARNING
            </p>

            <h1 className="mt-2 text-3xl font-bold md:text-4xl">
              Statistik Belajar
            </h1>

            <p className="mt-2 text-slate-400">
              Pantau perkembangan perjalanan bahasa Jepangmu.
            </p>
          </div>

          <Link
            href="/"
            className="rounded-xl border border-slate-700 px-5 py-3 text-sm transition hover:bg-slate-800"
          >
            ← Dashboard
          </Link>
        </header>

        {errorMessage ? (
          <section className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6">
            <p className="font-semibold text-amber-300">
              {errorMessage}
            </p>

            <Link
              href="/login"
              className="mt-4 inline-block text-cyan-400 hover:underline"
            >
              Login NIHORA →
            </Link>
          </section>
        ) : (
          <>
            <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                title="Total Kuis"
                value={quizzes.length}
                icon="📝"
                description="Seluruh kuis yang dikerjakan"
              />

              <StatCard
                title="Rata-rata Nilai"
                value={`${averageScore}%`}
                icon="🎯"
                description="Persentase jawaban benar"
              />

              <StatCard
                title="Nilai Tertinggi"
                value={`${highestScore}%`}
                icon="🏆"
                description="Pencapaian terbaik"
              />

              <StatCard
                title="Total XP"
                value={learning.total_xp}
                icon="⚡"
                description="Pengalaman belajar"
              />
            </section>

            <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard
                title="Pelajaran Selesai"
                value={totalLessons}
                icon="📚"
                description="Materi yang diselesaikan"
              />

              <StatCard
                title="Kosakata Dikuasai"
                value={vocabulary}
                icon="🈶"
                description="Kosakata yang sudah dikuasai"
              />

              <StatCard
                title="Waktu Belajar"
                value={`${Math.floor(totalStudyMinutes / 60)}j ${totalStudyMinutes % 60}m`}
                icon="⏱️"
                description="Akumulasi waktu belajar"
              />
            </section>

            <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
                <p className="text-sm text-slate-400">
                  🔥 Current Streak
                </p>
                <p className="mt-2 text-4xl font-bold text-orange-400">
                  {learning.current_streak} hari
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  Konsistensi belajar saat ini
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
                <p className="text-sm text-slate-400">
                  🏅 Longest Streak
                </p>
                <p className="mt-2 text-4xl font-bold text-cyan-400">
                  {learning.longest_streak} hari
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  Rekor belajar terlama
                </p>
              </div>
            </section>

            <section className="mb-6 rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <div className="mb-6">
                <h2 className="text-xl font-bold">
                  Progress Pembelajaran
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Perkembangan setiap kategori materi.
                </p>
              </div>

              <div className="mb-6 rounded-xl bg-slate-800 p-4">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-300">
                    Total Materi Selesai
                  </span>

                  <span className="font-bold text-cyan-400">
                    {totalCompletedCourses}/{totalCourseContent}
                  </span>
                </div>

                <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-700">
                  <div
                    className="h-full rounded-full bg-cyan-400 transition-all"
                    style={{
                      width: `${
                        totalCourseContent > 0
                          ? Math.min(
                              100,
                              (totalCompletedCourses /
                                totalCourseContent) *
                                100
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div className="space-y-6">
                {courses.map((course) => {
                  const percentage =
                    course.total > 0
                      ? Math.min(
                          100,
                          Math.round(
                            (course.completed / course.total) * 100
                          )
                        )
                      : 0;

                  return (
                    <div key={course.name}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">
                            {course.icon}
                          </span>

                          <span className="font-semibold">
                            {course.name}
                          </span>
                        </div>

                        <span className="text-sm text-slate-400">
                          {course.completed}/{course.total} ({percentage}%)
                        </span>
                      </div>

                      <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-cyan-500 transition-all"
                          style={{
                            width: `${percentage}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="mb-6 rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <div className="mb-6">
                <h2 className="text-xl font-bold">
                  Aktivitas Belajar
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Waktu belajar tujuh hari terakhir.
                </p>
              </div>

              <div className="flex h-48 items-end justify-between gap-3">
                {lastSevenDays.map((day) => (
                  <div
                    key={day.key}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <span className="text-xs text-slate-400">
                      {day.minutes}m
                    </span>

                    <div className="flex h-32 w-full max-w-12 items-end">
                      <div
                        className="w-full rounded-t-lg bg-cyan-500 transition-all"
                        style={{
                          height: `${
                            day.minutes > 0
                              ? Math.max(
                                  5,
                                  (day.minutes / maxMinutes) * 100
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>

                    <span className="text-xs text-slate-400">
                      {day.label}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="mb-6 rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <div className="mb-6">
                <h2 className="text-xl font-bold">
                  Grafik Perkembangan Nilai
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Sepuluh hasil ujian terakhir.
                </p>
              </div>

              {recentQuizzes.length === 0 ? (
                <p className="py-8 text-center text-slate-400">
                  Belum ada data nilai untuk ditampilkan.
                </p>
              ) : (
                <div className="flex h-48 items-end gap-3 overflow-x-auto pb-2">
                  {recentQuizzes.map((quiz) => {
                    const percentage =
                      quiz.total_questions > 0
                        ? Math.round(
                            (quiz.score / quiz.total_questions) * 100
                          )
                        : 0;

                    return (
                      <div
                        key={quiz.id}
                        className="flex h-full min-w-12 flex-1 flex-col items-center justify-end gap-2"
                      >
                        <span className="text-xs font-semibold text-cyan-400">
                          {percentage}%
                        </span>

                        <div className="flex h-32 w-full items-end">
                          <div
                            className={`w-full rounded-t-lg transition-all ${
                              percentage >= 80
                                ? "bg-emerald-500"
                                : percentage >= 60
                                  ? "bg-yellow-500"
                                  : "bg-cyan-500"
                            }`}
                            style={{
                              height: `${Math.max(percentage, 3)}%`,
                            }}
                          />
                        </div>

                        <span className="text-xs text-slate-400">
                          {formatDate(quiz.completed_at)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">
                    Riwayat Kuis
                  </h2>

                  <p className="mt-1 text-sm text-slate-400">
                    Sepuluh hasil ujian terbaru.
                  </p>
                </div>

                <Link
                  href="/history"
                  className="text-sm font-semibold text-cyan-400 hover:underline"
                >
                  Lihat Semua →
                </Link>
              </div>

              {quizzes.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-slate-400">
                    Belum ada riwayat kuis.
                  </p>

                  <Link
                    href="/quiz"
                    className="mt-4 inline-block text-cyan-400 hover:underline"
                  >
                    Mulai kuis pertama →
                  </Link>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-700 text-slate-400">
                        <th className="py-3 pr-4">Tanggal</th>
                        <th className="py-3 pr-4">Level</th>
                        <th className="py-3 pr-4">Jenis</th>
                        <th className="py-3 pr-4">Nilai</th>
                        <th className="py-3">Hasil</th>
                      </tr>
                    </thead>

                    <tbody>
                      {quizzes.slice(0, 10).map((quiz) => {
                        const percentage =
                          quiz.total_questions > 0
                            ? Math.round(
                                (quiz.score / quiz.total_questions) * 100
                              )
                            : 0;

                        return (
                          <tr
                            key={quiz.id}
                            className="border-b border-slate-800 last:border-0"
                          >
                            <td className="whitespace-nowrap py-4 pr-4 text-slate-300">
                              {formatDate(quiz.completed_at)}
                            </td>

                            <td className="py-4 pr-4 font-semibold text-cyan-400">
                              {quiz.jlpt_level}
                            </td>

                            <td className="py-4 pr-4 text-slate-300">
                              {quiz.quiz_type || "practice"}
                            </td>

                            <td className="whitespace-nowrap py-4 pr-4 text-slate-300">
                              {quiz.score}/{quiz.total_questions}
                            </td>

                            <td className="py-4">
                              <span
                                className={`rounded-lg px-3 py-1 font-semibold ${
                                  percentage >= 80
                                    ? "bg-emerald-500/15 text-emerald-400"
                                    : percentage >= 60
                                      ? "bg-yellow-500/15 text-yellow-400"
                                      : "bg-red-500/15 text-red-400"
                                }`}
                              >
                                {percentage}%
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                href="/quiz"
                className="rounded-xl bg-cyan-500 px-7 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400"
              >
                Kerjakan Kuis →
              </Link>

              <Link
                href="/"
                className="rounded-xl border border-slate-700 px-7 py-3 font-semibold transition hover:bg-slate-800"
              >
                Dashboard
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
