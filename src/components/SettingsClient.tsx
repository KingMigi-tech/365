"use client";

import { useState } from "react";
import Link from "next/link";
import { clearWorldState, exportWorldJson, importWorldJson } from "@/domain/life/store";
import { useWorldStore } from "@/domain/life/use-world-store";
import { exportStoreJson } from "@/lib/progress/local-store";
import { updateProfile } from "@/lib/progress/service";
import { useMiguelStore } from "@/lib/progress/use-store";

export function SettingsClient() {
  const store = useMiguelStore();
  const life = useWorldStore();
  const [overrides, setOverrides] = useState<{
    displayName?: string;
    challengeStartDate?: string;
    timezone?: string;
  }>({});
  const [message, setMessage] = useState<string | null>(null);
  const [worldBackupText, setWorldBackupText] = useState("");
  const [worldBackupMsg, setWorldBackupMsg] = useState<string | null>(null);
  const hasWorld = !!life;

  const name = overrides.displayName ?? store.profile.displayName ?? "";
  const startDate = overrides.challengeStartDate ?? store.profile.challengeStartDate;
  const timezone = overrides.timezone ?? store.profile.timezone;
  const isSsrStub = store.profile.id === "ssr";

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--teal)]">
          Profile & settings
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-fraunces)] text-3xl">Your learning setup</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--ink-soft)]">
          Your Day 1 is your start date — not a global calendar. Guest data stays on this device until
          authenticated sync exists.
        </p>
      </header>

      {isSsrStub ? (
        <p className="rounded-2xl border border-[var(--border)] px-4 py-3 text-sm text-[var(--ink-soft)]" role="status">
          Loading your settings…
        </p>
      ) : null}

      <form
        className="space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5"
        onSubmit={(e) => {
          e.preventDefault();
          updateProfile({
            displayName: name.trim() || undefined,
            challengeStartDate: startDate,
            timezone,
          });
          setOverrides({});
          setMessage("Settings saved on this device.");
        }}
      >
        <label className="block text-sm">
          Display name (optional)
          <input
            className="mt-1 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2"
            value={name}
            onChange={(e) => setOverrides((o) => ({ ...o, displayName: e.target.value }))}
            disabled={isSsrStub}
          />
        </label>
        <label className="block text-sm">
          Challenge start date (your Day 1)
          <input
            type="date"
            className="mt-1 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2"
            value={startDate}
            onChange={(e) => setOverrides((o) => ({ ...o, challengeStartDate: e.target.value }))}
            required
            disabled={isSsrStub}
          />
        </label>
        <label className="block text-sm">
          Time zone
          <input
            className="mt-1 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2"
            value={timezone}
            onChange={(e) => setOverrides((o) => ({ ...o, timezone: e.target.value }))}
            list="tz-hints"
            required
            disabled={isSsrStub}
          />
          <datalist id="tz-hints">
            <option value="UTC" />
            <option value="Africa/Accra" />
            <option value="Europe/London" />
            <option value="America/New_York" />
          </datalist>
        </label>
        <button
          type="submit"
          className="rounded-full bg-[var(--lime)] px-4 py-2 text-sm font-semibold text-[var(--lime-ink)] disabled:opacity-50"
          disabled={isSsrStub}
        >
          Save settings
        </button>
        {message ? <p className="text-sm text-[var(--ink-soft)]">{message}</p> : null}
      </form>

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5">
        <h2 className="font-[family-name:var(--font-fraunces)] text-xl">Mentor AI resources</h2>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          View the server-side Mentor token budget, warnings and feature usage. API credentials are never shown.
        </p>
        <Link
          href="/mentor/resources"
          className="mt-4 inline-flex rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--teal)]"
        >
          Open Mentor resource dashboard
        </Link>
        <Link
          href="/mentor/evaluation"
          className="mt-3 ml-3 inline-flex rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--teal)]"
        >
          Open evaluation dashboard
        </Link>
      </section>

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5">
        <h2 className="font-[family-name:var(--font-fraunces)] text-xl">Academy backup</h2>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Export creates a JSON backup of Academy progress and journals only. Does not include Life or
          Market Lab. Authenticated cloud sync arrives after Supabase auth is configured.
        </p>
        <button
          type="button"
          className="btn-inverse mt-4 rounded-full px-4 py-2 text-sm font-semibold"
          onClick={() => {
            const blob = new Blob([exportStoreJson()], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "miguel365-backup.json";
            a.click();
            URL.revokeObjectURL(url);
            setMessage("Academy backup downloaded.");
          }}
        >
          Export Academy JSON
        </button>
      </section>

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5">
        <h2 className="font-[family-name:var(--font-fraunces)] text-xl">Backup (world only)</h2>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Versioned JSON envelope <code className="text-[var(--ink)]">miguel365.world.backup</code>.
          Does not export Academy or Market Lab.
          {!hasWorld ? (
            <>
              {" "}
              No life in progress — start one in{" "}
              <Link href="/world" className="text-[var(--teal)] underline">
                Life
              </Link>
              .
            </>
          ) : null}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-full border border-[var(--border)] px-4 py-2 text-sm disabled:opacity-50"
            disabled={!hasWorld}
            onClick={() => {
              try {
                const json = exportWorldJson();
                setWorldBackupText(json);
                void navigator.clipboard?.writeText(json);
                setWorldBackupMsg("Exported (copied when clipboard available).");
              } catch (e) {
                setWorldBackupMsg(e instanceof Error ? e.message : "Export failed");
              }
            }}
          >
            Export life
          </button>
          <button
            type="button"
            className="rounded-full border border-[var(--border)] px-4 py-2 text-sm"
            onClick={() => {
              try {
                importWorldJson(worldBackupText, { overwrite: true });
                setWorldBackupMsg("Imported world backup.");
              } catch (e) {
                setWorldBackupMsg(e instanceof Error ? e.message : "Import failed");
              }
            }}
          >
            Import overwrite
          </button>
          <button
            type="button"
            className="rounded-full border border-[var(--danger)] px-4 py-2 text-sm text-[var(--danger)] disabled:opacity-50"
            disabled={!hasWorld}
            onClick={() => {
              if (confirm("Reset this fictional life? Academy progress is kept separate.")) {
                clearWorldState();
                setWorldBackupText("");
                setWorldBackupMsg("Life reset on this device.");
              }
            }}
          >
            Reset life
          </button>
        </div>
        <textarea
          className="mt-3 min-h-24 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 font-mono text-[11px]"
          placeholder="Paste world backup JSON here to restore…"
          value={worldBackupText}
          onChange={(e) => setWorldBackupText(e.target.value)}
          aria-label="World backup JSON"
        />
        {worldBackupMsg ? (
          <p className="mt-2 text-xs text-[var(--ink-soft)]" role="status">
            {worldBackupMsg}
          </p>
        ) : null}
      </section>

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5 text-sm text-[var(--ink-soft)]">
        <h2 className="font-[family-name:var(--font-fraunces)] text-xl text-[var(--ink)]">
          Accessibility
        </h2>
        <p className="mt-2">
          Respects system light/dark preference and reduced-motion. Prefer keyboard Tab/Enter through
          lessons. More remappable themes are planned — not built yet.
        </p>
      </section>
    </div>
  );
}
