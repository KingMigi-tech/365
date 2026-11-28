export type TrackId =
  | "environment"
  | "blink"
  | "character"
  | "foreground"
  | "breathing"
  | "gaze"
  | "head"
  | "expression"
  | "fallback";
export type AssetStatus = "available" | "provisional" | "missing" | "rejected";

export type AnimationAsset = {
  id: string;
  path: string | null;
  track: TrackId;
  status: AssetStatus;
  label: string;
};

export type AnimationTrack = {
  id: TrackId;
  label: string;
  /** Only true when every required frame is `available` (not provisional/missing/rejected). */
  active: boolean;
  frames: AnimationAsset[];
  missingIds: string[];
};

/** Master compositor canvas — shared with Task 7 OpeningAnimationReview. */
export const animationCanvas = { width: 1672, height: 941 } as const;
export const animationPlacement = {
  characterTranslate: [610, 220] as const,
  characterTargetWidth: 780,
  eyePatch: { x: 190, y: 182, width: 150, height: 58 },
  anchors: ["noseTip", "leftEyeOuter", "rightEyeOuter", "sternum", "leftShoulder", "rightShoulder", "tableContact"],
} as const;

/**
 * Inventory mirrors scripts/art/episode01-animation-manifest.json.
 * Activate tracks only when every frame is `available` with a real path.
 */
export const animationAssets: AnimationAsset[] = [
  { id: "room.clean", path: "/journey-art/staging/episode01/apartment-clean-v1.png", track: "environment", status: "available", label: "Clean apartment" },
  { id: "blink.open", path: "/journey-art/staging/episode01/animation/blink-open-v1.png", track: "blink", status: "available", label: "Eyes open" },
  { id: "blink.half", path: "/journey-art/staging/episode01/animation/blink-half-v1.png", track: "blink", status: "available", label: "Half blink" },
  { id: "blink.closed", path: "/journey-art/staging/episode01/animation/blink-closed-v1.png", track: "blink", status: "available", label: "Eyes closed" },
  { id: "character.seated.matte", path: "/journey-art/staging/episode01/animation/seated-character-v1-attempt.jpg", track: "character", status: "rejected", label: "Seated matte attempt (rejected)" },
  { id: "foreground.table", path: "/journey-art/staging/episode01/animation/foreground-table-v1.png", track: "foreground", status: "provisional", label: "Foreground table (provisional)" },
  { id: "breath.rest", path: null, track: "breathing", status: "missing", label: "Breath rest" },
  { id: "breath.inhale", path: null, track: "breathing", status: "missing", label: "Breath inhale" },
  { id: "breath.exhale", path: null, track: "breathing", status: "missing", label: "Breath exhale" },
  { id: "gaze.01", path: null, track: "gaze", status: "missing", label: "Gaze 1" },
  { id: "gaze.02", path: null, track: "gaze", status: "missing", label: "Gaze 2" },
  { id: "gaze.03", path: null, track: "gaze", status: "missing", label: "Gaze 3" },
  { id: "gaze.04", path: null, track: "gaze", status: "missing", label: "Gaze 4" },
  { id: "gaze.05", path: null, track: "gaze", status: "missing", label: "Gaze 5" },
  { id: "head.01", path: null, track: "head", status: "missing", label: "Head 1" },
  { id: "head.02", path: null, track: "head", status: "missing", label: "Head 2" },
  { id: "head.03", path: null, track: "head", status: "missing", label: "Head 3" },
  { id: "head.04", path: null, track: "head", status: "missing", label: "Head 4" },
  { id: "head.05", path: null, track: "head", status: "missing", label: "Head 5" },
  { id: "expression.worried", path: null, track: "expression", status: "missing", label: "Worried expression" },
  { id: "fallback.static", path: "/journey-art/scenes/a01-room-rent-worry.jpg", track: "fallback", status: "available", label: "Static opening fallback" },
];

const labels: Record<TrackId, string> = {
  environment: "Environment / room",
  blink: "Blink",
  character: "Seated character matte",
  foreground: "Foreground table",
  breathing: "Breathing",
  gaze: "Gaze",
  head: "Head reaction",
  expression: "Facial expression",
  fallback: "Static fallback",
};

const trackOrder: TrackId[] = [
  "environment", "blink", "character", "foreground", "breathing", "gaze", "head", "expression", "fallback",
];

export function buildAnimationTracks(assets: AnimationAsset[] = animationAssets): AnimationTrack[] {
  return trackOrder.map((id) => {
    const frames = assets.filter((a) => a.track === id);
    const missingIds = frames.filter((a) => a.status !== "available").map((a) => a.id);
    const active = frames.length > 0 && missingIds.length === 0 && frames.every((a) => !!a.path);
    return { id, label: labels[id], active, frames, missingIds };
  });
}

export function activeTrackIds(tracks: AnimationTrack[] = buildAnimationTracks()): TrackId[] {
  return tracks.filter((t) => t.active).map((t) => t.id);
}
