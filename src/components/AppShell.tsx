"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const nav = [
  { href: "/", label: "Today" },
  { href: "/world", label: "Life" },
  { href: "/progress", label: "Academy" },
  { href: "/lab", label: "Lab" },
  { href: "/journal", label: "Journal" },
  { href: "/feedback", label: "Discovery" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const pathname = usePathname();

  if (pathname === "/world" || pathname.startsWith("/world/episode")) {
    return <main id="main-content">{children}</main>;
  }

  return (
    <div className="relative z-10 flex min-h-dvh flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[var(--lime)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--lime-ink)]"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[color-mix(in_oklab,var(--paper)_88%,transparent)] backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="group flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--teal-deep)] text-xs font-bold tracking-tight text-[var(--lime)] shadow-[0_0_20px_var(--glow)]">
              TJ
            </span>
            <span className="font-[family-name:var(--font-fraunces)] text-lg tracking-tight text-[var(--ink)]">
              The <span className="text-[var(--teal)]">Journey</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {nav.map((item) => {
              const current =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-sm transition",
                    current
                      ? "on-lime bg-[var(--lime)] font-semibold text-[var(--lime-ink)]"
                      : "text-[var(--ink-soft)] hover:bg-[var(--paper-elevated)] hover:text-[var(--ink)]",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <p className="hidden text-[10px] uppercase tracking-[0.14em] text-[var(--ink-soft)] md:block">
            {process.env.NEXT_PUBLIC_RELEASE_STATUS ?? "Built locally"} · v
            {process.env.NEXT_PUBLIC_APP_VERSION ?? "0.3.0-journey"}
          </p>
        </div>
        <nav
          className="flex gap-1 overflow-x-auto border-t border-[var(--border)] px-2 py-2 lg:hidden"
          aria-label="Mobile"
        >
          {nav.map((item) => {
            const current =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium",
                  current
                    ? "on-lime bg-[var(--lime)] font-semibold text-[var(--lime-ink)]"
                    : "bg-[var(--paper-elevated)] text-[var(--ink)]",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main
        id="main-content"
        className={cn("mx-auto w-full max-w-5xl flex-1 px-4 py-6", className)}
      >
        {children}
      </main>
      <footer className="border-t border-[var(--border)] px-4 py-6 text-center text-xs text-[var(--ink-soft)]">
        The Journey — educational life & money simulation. Fictional balances only. No real-money
        trading, gambling deposits, or investment advice.
      </footer>
    </div>
  );
}
