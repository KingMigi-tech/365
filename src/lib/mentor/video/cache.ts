import type { VideoResearchFinding } from "./schema";
import { videoResearchFindingSchema } from "./schema";

/** Digest-keyed cache so previously processed authorized assets are not re-billed. */
export function createVideoResearchCache() {
  const byDigest = new Map<string, VideoResearchFinding>();

  return {
    get(contentDigest: string) {
      const hit = byDigest.get(contentDigest);
      return hit ? videoResearchFindingSchema.parse({ ...structuredClone(hit), cached: true }) : undefined;
    },
    set(finding: VideoResearchFinding) {
      const parsed = videoResearchFindingSchema.parse(finding);
      byDigest.set(parsed.asset.contentDigest, { ...parsed, cached: false });
      return structuredClone(parsed);
    },
    has(contentDigest: string) {
      return byDigest.has(contentDigest);
    },
    size() {
      return byDigest.size;
    },
    clear() {
      byDigest.clear();
    },
  };
}

export type VideoResearchCache = ReturnType<typeof createVideoResearchCache>;
