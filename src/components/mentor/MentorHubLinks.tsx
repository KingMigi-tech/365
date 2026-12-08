"use client";

import Link from "next/link";
import type { MentorFeatureFlags } from "@/lib/mentor/integration";

export function MentorHubLinks({ flags }: { flags: MentorFeatureFlags }) {
  const links = [
    flags.budgetDashboard ? { href: "/mentor/resources", label: "Token budget" } : null,
    flags.evaluationDashboard ? { href: "/mentor/evaluation", label: "Evaluation" } : null,
  ].filter(Boolean) as Array<{ href: string; label: string }>;

  if (!links.length) return null;

  return (
    <nav className="mentor-hub-links" aria-label="Mentor dashboards">
      <p className="mentor-eyebrow">MENTOR TOOLS</p>
      <ul>
        {links.map(link => (
          <li key={link.href}>
            <Link href={link.href}>{link.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
