// ─────────────────────────────────────────────────────────────────────────────
// AVATAR DIALOGUES
//
// After every quiz attempt the player's TFI avatar slides in from the bottom-left
// and says a line based on how well they did. Tiers are chosen by accuracy:
//
//   perfect   → every answer correct
//   excellent → 80%+
//   good      → 60%+
//   okay      → 40%+
//   poor      → 1–39%
//   zero      → no correct answers
//
// Two line sets are used:
//   GOOD runs (perfect / excellent / good) → the hype lines
//   WEAK runs (okay / poor / zero)         → the "not good" lines
// Add as many lines as you like to each array — one is picked per attempt.
// ─────────────────────────────────────────────────────────────────────────────

export type DialogueTier =
  | "perfect"
  | "excellent"
  | "good"
  | "okay"
  | "poor"
  | "zero";

export interface DialogueSet {
  tier: DialogueTier;
  label: string;
  lines: string[];
}

// Lines the avatar speaks when the player did well.
const GOOD_LINES = [
  "Ohooo! Brain ki full power ichinattunnav!",
  "Super ra! Nee knowledge range vere level!",
  "Questions enni tough aina… nee mundhu thala vanchalsindhe!",
  "Mass performance! Ilaage continue cheyyi!",
  "Nuvvu aadatledu… QUEST ni rule chesthunnav!",
];

// Lines the avatar speaks when the player struggled.
const WEAK_LINES = [
  "Ayyayyo! Answers anni opposite direction lo pothunnaye!",
  "Brain konchem buffering lo unnattundhi!",
  "Thappulu jaruguthayi ra… Google kuda first time correct cheppaledhu!",
  "Questions ki nuvvu confuse avuthunnava… leka questions ninnu confuse chesthunnaya?",
  "Ammo! Ee round konchem reverse gear lo vellindhe!",
  "Parledhu ra! Mistakes ki kuda oka fan base untundhi!",
];

export const DIALOGUES: Record<DialogueTier, DialogueSet> = {
  perfect: {
    tier: "perfect",
    label: "Flawless",
    lines: GOOD_LINES,
  },
  excellent: {
    tier: "excellent",
    label: "Excellent",
    lines: GOOD_LINES,
  },
  good: {
    tier: "good",
    label: "Good",
    lines: GOOD_LINES,
  },
  okay: {
    tier: "okay",
    label: "Getting there",
    lines: WEAK_LINES,
  },
  poor: {
    tier: "poor",
    label: "Rough",
    lines: WEAK_LINES,
  },
  zero: {
    tier: "zero",
    label: "Wiped out",
    lines: WEAK_LINES,
  },
};

export function tierForAccuracy(accuracy: number, score: number): DialogueTier {
  if (score <= 0) return "zero";
  if (accuracy >= 1) return "perfect";
  if (accuracy >= 0.8) return "excellent";
  if (accuracy >= 0.6) return "good";
  if (accuracy >= 0.4) return "okay";
  return "poor";
}

function hashSeed(seed: number): number {
  let value = Math.floor(seed) % 2_147_483_647;
  value = (value ^ 61) ^ (value >>> 16);
  value = value + (value << 3);
  value = value ^ (value >>> 4);
  value = Math.imul(value, 0x27d4eb2d);
  value = value ^ (value >>> 15);
  return Math.abs(value);
}

export function pickDialogue(tier: DialogueTier, seed: number): string {
  const { lines } = DIALOGUES[tier];
  if (lines.length === 0) return "";
  return lines[hashSeed(seed) % lines.length];
}
