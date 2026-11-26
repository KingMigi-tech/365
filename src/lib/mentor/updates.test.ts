import { expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { ingestAcademy } from "./knowledge";
import { prepareAcademyUpdate } from "./updates.server";

it("detects revisions without retraining, preserves history, and removes withdrawn sources from search", async () => {
  const source = ingestAcademy("2026-11-26T00:00:00Z")[0];
  expect(prepareAcademyUpdate([], [source]).active).toHaveLength(0);
  // Synthetic approval for testing only; no production approval is recorded.
  source.source.reviewStatus = "reviewed";
  source.source.reviewer = "test fixture";
  source.source.reviewedAt = "2026-11-26T00:00:00Z";
  const first = prepareAcademyUpdate([], [source]);
  source.source.ingestedAt = "2026-11-27T00:00:00Z";
  expect(prepareAcademyUpdate(first.history, [source]).history).toHaveLength(1);
  source.title = "Revised stock explanation";
  const revised = prepareAcademyUpdate(first.history, [source]);
  expect(revised.active[0].revision).toBe(2);
  expect((await revised.retriever.search("revised stock"))[0].entry.title).toBe(source.title);
  expect(first.history[0].entry.title).not.toBe(source.title);
  expect(prepareAcademyUpdate(revised.history, []).active).toHaveLength(0);
  source.source.reviewStatus = "withdrawn";
  expect(await prepareAcademyUpdate(revised.history, [source]).retriever.search("stock")).toEqual([]);
});
