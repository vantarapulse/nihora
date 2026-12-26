
"use client";

import { useEffect, useState } from "react";
import JapaneseKeyboard from "@/components/keyboard/JapaneseKeyboard";

type Script = "hiragana" | "katakana";

export default function KeyboardPage() {
  const [script, setScript] = useState<Script>("hiragana");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const selected = params.get("script");

    if (selected === "hiragana" || selected === "katakana") {
      setScript(selected);
    }
  }, []);

  return <JapaneseKeyboard initialScript={script} />;
}
