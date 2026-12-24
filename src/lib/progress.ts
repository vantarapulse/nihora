
import { supabase } from "@/lib/supabase";

// ==========================================
// RECORD DAILY STUDY ACTIVITY
// ==========================================

export async function recordStudyActivity(minutes = 1) {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      success: false,
      message: "User not logged in",
    };
  }

  const today = new Date().toLocaleDateString("en-CA");

  const { data: existing } = await supabase
    .from("study_activity")
    .select("minutes_studied")
    .eq("user_id", user.id)
    .eq("activity_date", today)
    .maybeSingle();

  const totalMinutes =
    (existing?.minutes_studied || 0) + minutes;

  const { error } = await supabase
    .from("study_activity")
    .upsert(
      {
        user_id: user.id,
        activity_date: today,
        minutes_studied: totalMinutes,
      },
      {
        onConflict: "user_id,activity_date",
      }
    );

  if (error) {
    console.error("Study activity error:", error.message);

    return {
      success: false,
      message: error.message,
    };
  }

  return { success: true };
}

// ==========================================
// AWARD XP
// ==========================================

export async function awardLearningXP(xp: number) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      message: "User not logged in",
    };
  }

  const { data, error } = await supabase.rpc(
    "add_learning_xp",
    {
      p_xp: xp,
    }
  );

  if (error) {
    console.error("XP error:", error.message);

    return {
      success: false,
      message: error.message,
    };
  }

  return {
    success: true,
    data: data?.[0] || null,
  };
}

// ==========================================
// RECORD COMPLETED LESSON
// ==========================================

export async function recordLessonProgress(
  course: string,
  lessonKey: string
) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      message: "User not logged in",
    };
  }

  // Check previous lesson status
  const { data: previous } = await supabase
    .from("lesson_progress")
    .select("completed")
    .eq("user_id", user.id)
    .eq("course", course)
    .eq("lesson_key", lessonKey)
    .maybeSingle();

  const alreadyCompleted = previous?.completed === true;

  // Save lesson progress
  const { error } = await supabase
    .from("lesson_progress")
    .upsert(
      {
        user_id: user.id,
        course,
        lesson_key: lessonKey,
        completed: true,
        completed_at: new Date().toISOString(),
      },
      {
        onConflict: "user_id,course,lesson_key",
      }
    );

  if (error) {
    console.error("Lesson progress error:", error.message);

    return {
      success: false,
      message: error.message,
    };
  }

  // Award XP only once
  let xpAwarded = 0;

  if (!alreadyCompleted) {
    const xpResult = await awardLearningXP(20);

    if (xpResult.success) {
      xpAwarded = 20;
    } else {
      console.error("Lesson XP could not be awarded");
    }
  }

  await recordStudyActivity(1);

  return {
    success: true,
    xpAwarded,
    message: alreadyCompleted
      ? "Lesson already completed"
      : "Lesson completed",
  };
}

// ==========================================
// RECORD MASTERED VOCABULARY
// ==========================================

export async function recordVocabulary(
  word: string,
  reading: string,
  meaning: string,
  jlptLevel = "N5"
) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      message: "User not logged in",
    };
  }

  // Check whether vocabulary was already mastered
  const { data: previous } = await supabase
    .from("vocabulary_progress")
    .select("mastered")
    .eq("user_id", user.id)
    .eq("word", word)
    .maybeSingle();

  const alreadyMastered = previous?.mastered === true;

  // Save vocabulary progress
  const { error } = await supabase
    .from("vocabulary_progress")
    .upsert(
      {
        user_id: user.id,
        word,
        reading,
        meaning,
        jlpt_level: jlptLevel,
        mastered: true,
      },
      {
        onConflict: "user_id,word",
      }
    );

  if (error) {
    console.error("Vocabulary progress error:", error.message);

    return {
      success: false,
      message: error.message,
    };
  }

  let xpAwarded = 0;

  if (!alreadyMastered) {
    const xpResult = await awardLearningXP(5);

    if (xpResult.success) {
      xpAwarded = 5;
    } else {
      console.error("Vocabulary XP could not be awarded");
    }
  }

  await recordStudyActivity(1);

  return {
    success: true,
    xpAwarded,
  };
}
