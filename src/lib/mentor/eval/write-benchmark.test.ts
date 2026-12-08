import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  compareEvalReports,
  createCandidateAdapter,
  createFrozenBaselineAdapter,
  runMentorEvaluation,
} from "./index";

describe("M9.6 initial benchmark artifact", () => {
  it("writes docs/m9-6-initial-benchmark.json from the frozen runner", async () => {
    if (process.env.WRITE_MENTOR_BENCHMARK !== "1") {
      expect(true).toBe(true);
      return;
    }
    const baseline = await runMentorEvaluation({
      adapter: createFrozenBaselineAdapter(),
      runId: "docs-baseline",
    });
    const candidate = await runMentorEvaluation({
      adapter: createCandidateAdapter("candidate-m9.6-offline"),
      runId: "docs-candidate",
    });
    const comparison = compareEvalReports(baseline, candidate);
    const path = resolve("docs/m9-6-initial-benchmark.json");
    writeFileSync(path, JSON.stringify({
      generatedAt: new Date().toISOString(),
      baseline,
      candidate,
      comparison,
    }, null, 2));
    expect(baseline.subjects.length).toBeGreaterThan(0);
  });
});
