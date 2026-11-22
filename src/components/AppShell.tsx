import Link from "next/link";
import { cn } from "@/lib/cn";

const nav = [
  { href: "/", label: "Home" },
  { href: "/progress", label: "Journey" },
  { href: "/journal", label: "Learning" },
  { href: "/feedback", label: "Discovery" },
];

export function AppShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="relative z-10 flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[color-mix(in_oklab,var(--paper)_82%,transparent)] backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="group flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--ink)] text-sm font-bold text-[var(--lime)] shadow-[0_0_24px_var(--glow)]">
              365
            </span>
            <span className="font-[family-name:var(--font-fraunces)] text-lg tracking-tight text-[var(--ink)]">
              Miguel <span className="text-[var(--teal)]">365</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-1 sm:flex" aria-label="Primary">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full px-3 py-1.5 text-sm text-[var(--ink-soft)] transition hover:bg-[var(--paper-elevated)] hover:text-[var(--ink)]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <p className="hidden text-[10px] uppercase tracking-[0.14em] text-[var(--ink-soft)] md:block">
            {process.env.NEXT_PUBLIC_RELEASE_STATUS ?? "Built locally"} · v
            {process.env.NEXT_PUBLIC_APP_VERSION ?? "0.1.0-phase1"}
          </p>
        </div>
        <nav
          className="flex gap-1 overflow-x-auto border-t border-[var(--border)] px-2 py-2 sm:hidden"
          aria-label="Mobile"
        >
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-full bg-[var(--paper-elevated)] px-3 py-1.5 text-xs text-[var(--ink)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className={cn("mx-auto w-full max-w-5xl flex-1 px-4 py-6", className)}>
        {children}
      </main>
      <footer className="border-t border-[var(--border)] px-4 py-6 text-center text-xs text-[var(--ink-soft)]">
        Educational simulated practice only. No real-money trading, leverage, or investment advice.
      </footer>
    </div>
  );
}
