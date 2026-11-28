"use client";

import { MarketLabClient } from "@/components/market-lab/MarketLabClient";
import { LabMentor } from "@/components/mentor/ContextMentors";

/** /lab entry — Miguel Market Lab Explorer vertical slice. */
export function LabClient() {
  return <div className="mentor-lab-layout"><LabMentor /><MarketLabClient /></div>;
}
