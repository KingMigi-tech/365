"use client";

import Link from "next/link";
import { useState } from "react";
import { curriculumRegistry, isFullLesson } from "@/curriculum";
import {
  exportStoreJson,
  importLegacyV3,
  importStoreJson,
  peekLegacyV3,
} from "@/lib/progress/local-store";
import type { DayProgress } from "@/lib/progress/types";
import { useMiguelStore } from "@/lib/progress/use-store";
import { cn } from "@/lib/cn";

function statusFor(
  day: number,
  dayProgress: Record<string, DayProgress>,
): DayProgress["status"] {
  const p = dayProgress[String(day)];
  if (p) return p.status;
  if (day === 1) return "available";
  return "locked";
}

export function ProgressClient() {
  const store = useMiguelStore();
  const [message, setMessage] = useState<string | null>(null);
  const legacyPresent = Boolean(peekLegacyV3());

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--teal)]">
          365-day journey map
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-fraunces)] text-3xl">Progress</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--ink-soft)]">
          Calendar learning progress is separate from calendar dates. Draft days are labelled and
          not pretend-complete.
        </p>
      </header>

      <div className="grid grid-cols-5 gap-2 sm:grid-cols-7 md:grid-cols-10">
        {curriculumRegistry.slice(0, 30).map((entry) => {
          const st = statusFor(entry.day, store.dayProgress);
          const full = isFullLesson(entry);
          return (
            <Link
              key={entry.day}
              href={`/learn/${entry.day}`}
              title={entry.title}
              className={cn(
                "aspect-square rounded-2xl border p-1 text-center text-xs transition",
                st === "completed" &&
                  "border-[var(--success)] bg-[color-mix(in_oklab,var(--success)_18%,transparent)]",
                st === "available" &&
                  "border-[var(--lime)] bg-[color-mix(in_oklab,var(--lime)_16%,transparent)]",
                st === "in_progress" &&
                  "border-[var(--cyan)] bg-[color-mix(in_oklab,var(--cyan)_16%,transparent)]",
                st === "needs_review" &&
                  "border-[var(--warn)] bg-[color-mix(in_oklab,var(--warn)_16%,transparent)]",
                st === "locked" && "border-[var(--border)] opacity-60",
                !full && "border-dashed",
              )}
            >
              <span className="block font-semibold">{entry.day}</span>
              <span className="block text-[9px] uppercase tracking-wide text-[var(--ink-soft)]">
                {full ? st.replace("_", " ") : "draft"}
              </span>
            </Link>
          );
        })}
      </div>

      <p className="text-xs text-[var(--ink-soft)]">
        Showing Month 1 map (Days 1–30). Full 365 titles exist in the curriculum registry; authored
        interactive lessons are Days 1–7 in Phase 1.
      </p>

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5">
        <h2 className="font-[family-name:var(--font-fraunces)] text-xl">Backup & migration</h2>
        <p className="mt-1 text-sm text-[var(--ink-soft)]">
          Export JSON for safekeeping. Import confirms overwrite. Legacy key{" "}
          <code>miguel365_beginner_v3</code> {legacyPresent ? "detected on this browser." : "not detected."}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-full bg-[var(--ink)] px-4 py-2 text-sm text-[var(--lime)]"
            onClick={() => {
              const blob = new Blob([exportStoreJson()], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "miguel365-backup.json";
              a.click();
              URL.revokeObjectURL(url);
              setMessage("Backup downloaded.");
            }}
          >
            Export backup
          </button>
          <label className="cursor-pointer rounded-full border border-[var(--border)] px-4 py-2 text-sm">
            Import backup
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const text = await file.text();
                const ok = window.confirm("Overwrite current local progress with this backup?");
                if (!ok) return;
                try {
                  importStoreJson(text, { overwrite: true });
                  setMessage("Import complete. Progress restored from validated backup.");
                } catch (err) {
                  setMessage(
                    err instanceof Error
                      ? `${err.message} Your current progress was not overwritten.`
                      : "Import failed — current progress kept.",
                  );
                }
              }}
            />
          </label>
          <button
            type="button"
            className="rounded-full border border-[var(--border)] px-4 py-2 text-sm"
            onClick={() => {
              if (!peekLegacyV3()) {
                setMessage("No legacy v3 data found.");
                return;
              }
              const ok = window.confirm(
                "Import miguel365_beginner_v3 and overwrite current store?",
              );
              if (!ok) return;
              try {
                importLegacyV3(true);
                setMessage("Legacy import mapped.");
              } catch (err) {
                setMessage(err instanceof Error ? err.message : "Legacy import failed");
              }
            }}
          >
            Import legacy v3
          </button>
        </div>
        {message ? <p className="mt-3 text-sm text-[var(--ink-soft)]">{message}</p> : null}
      </section>
    </div>
  );
}
