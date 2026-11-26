"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { switchWorldScenario } from "@/domain/life/store";
import type { ScenarioId } from "@/domain/life/types";

export function SavedLives({ current }: { current: ScenarioId }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  function open(scenario: ScenarioId) {
    try {
      const life = switchWorldScenario(scenario);
      setError(null);
      router.push(scenario === "connected_lives" && life.narrative.activeStoryId === "A01" ? "/world" : "/world/records");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not open this life."); }
  }
  return <section aria-label="Your lives" className="rounded-2xl border border-[var(--border)] p-5">
    <h2 className="text-xl font-semibold">Your lives</h2>
    <p className="my-3 text-sm">Each story keeps its own progress on this device. Open a life to start or resume it.</p>
    <div className="flex flex-wrap gap-3">
      <button className="btn-inverse rounded-full px-4 py-2" onClick={() => open("connected_lives")}>
        {current === "connected_lives" ? "Continue Connected Lives" : "Play The Last Hundred"}
      </button>
      {current !== "new_professional" && <button className="rounded-full border px-4 py-2" onClick={() => open("new_professional")}>Open New Professional</button>}
      {current !== "ten_dollar_start" && <button className="rounded-full border px-4 py-2" onClick={() => open("ten_dollar_start")}>Open The $10 Start</button>}
    </div>
    {error && <p role="alert" className="mt-3">{error}</p>}
  </section>;
}
