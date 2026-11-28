"use client";

import type { DayLesson } from "@/curriculum/types";
import { useWorldStore } from "@/domain/life/use-world-store";
import { useLabStore } from "@/lib/market-lab/use-lab-store";
import { academyMentorContext, labMentorContext, lifeMentorContext } from "@/lib/mentor/product-context";
import { MentorLauncher } from "./MentorLauncher";
import { MentorPanel } from "./MentorPanel";

export function AcademyMentor({ lesson }: { lesson: DayLesson }) {
  return <MentorLauncher context={academyMentorContext(lesson)} />;
}
export function LifeMentor() {
  const life = useWorldStore();
  return <MentorLauncher context={lifeMentorContext(life)} cinematic />;
}
export function LabMentor() {
  const lab = useLabStore();
  const context = labMentorContext(lab);
  return <details className="mentor-lab-workspace" open><summary>✦ Mentor workspace <span>Concepts, explanations &amp; practice</span></summary>
    <MentorPanel key={context.identity} context={context} />
  </details>;
}
