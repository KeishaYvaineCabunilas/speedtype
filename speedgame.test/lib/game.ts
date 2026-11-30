export const PASSAGE_CATEGORIES = {
  quotes: {
    label: "Cozy Quotes",
    difficulty: "Easy",
    passages: [
      "A tiny pudding pup naps beneath the warm afternoon sun.",
      "Kindness is a little treat you can share every day.",
      "Slow paws, soft clouds, and one very important snack.",
    ],
  },
  recipes: {
    label: "Bakery Recipes",
    difficulty: "Medium",
    passages: [
      "Mix 2 cups flour, 1 egg, and a spoonful of honey.",
      "Bake the little berry buns at 350°F for 12 minutes!",
      "Stir gently; add cinnamon, sugar, and a pinch of love.",
    ],
  },
  fairyTales: {
    label: "Fairy Tales",
    difficulty: "Storytime",
    passages: [
      "A little fox followed a trail of stars to a moonlit cake.",
      "The kind princess shared her warm cloak with a sleepy dragon.",
      "A tiny mouse found a golden key beneath the old oak tree.",
    ],
  },
} as const;

export type PassageCategory = keyof typeof PASSAGE_CATEGORIES;
export type RaceMode = "finish-first" | "timed-sprint";

export const PLAYER_AVATARS = [
  { id: "pompompurin", name: "Pompompurin", emoji: "🐶" },
  { id: "muffin", name: "Muffin", emoji: "🐹" },
  { id: "scone", name: "Scone", emoji: "🐭" },
  { id: "pudding", name: "Pudding Cup", emoji: "🍮" },
] as const;

export type PlayerAvatarId = (typeof PLAYER_AVATARS)[number]["id"];

export const LOBBY_EMOTES = ["Ganbare!", "So fast!", "Pudding power!", "Rematch?"] as const;

export function getPassage(category: PassageCategory): string {
  const passages = PASSAGE_CATEGORIES[category].passages;
  return passages[Math.floor(Math.random() * passages.length)];
}

export function getAvatar(avatarId: string | undefined) {
  return PLAYER_AVATARS.find((avatar) => avatar.id === avatarId) ?? PLAYER_AVATARS[0];
}

export const GUEST_NAMES = ["PuddingPal", "CaramelPup", "BiscuitBean", "MochiMutt"];
export const ROOM_CODE_PATTERN = /^[A-Z0-9]{4}$/;

export type RoomPhase = "connecting" | "lobby" | "countdown" | "racing" | "results" | "error";

export type PlayerPresence = {
  participantId: string;
  nickname: string;
  ready: boolean;
  host: boolean;
  avatar: PlayerAvatarId;
  category: PassageCategory;
  raceMode: RaceMode;
};

export type RaceMetrics = {
  wpm: number;
  accuracy: number;
  elapsedMs: number;
  progress: number;
  streak: number;
  correctCharacters: number;
  errorCount: number;
};

export type RaceMessage =
  | {
      version: 1;
      roomCode: string;
      roundId: string;
      senderId: string;
      type: "countdown";
      passage: string;
      startAt: number;
      raceMode: RaceMode;
    }
  | {
      version: 1;
      roomCode: string;
      roundId: string;
      senderId: string;
      type: "progress";
      metrics: RaceMetrics;
    }
  | {
      version: 1;
      roomCode: string;
      roundId: string;
      senderId: string;
      type: "finish";
      metrics: RaceMetrics;
      finishedAt: number;
    }
  | {
      version: 1;
      roomCode: string;
      roundId: string;
      senderId: string;
      type: "sprint-end";
      metrics: RaceMetrics;
      finishedAt: number;
    }
  | {
      version: 1;
      roomCode: string;
      roundId: string;
      senderId: string;
      type: "replay";
    }
  | {
      version: 1;
      roomCode: string;
      roundId: string;
      senderId: string;
      type: "emote";
      text: (typeof LOBBY_EMOTES)[number];
    };

export type RaceFinish = {
  participantId: string;
  metrics: RaceMetrics;
  finishedAt: number;
};

export function compareSprintScores(left: RaceMetrics, right: RaceMetrics): number {
  if (left.correctCharacters !== right.correctCharacters) {
    return left.correctCharacters - right.correctCharacters;
  }
  return right.errorCount - left.errorCount;
}

export function calculateMetrics(
  typedText: string,
  passage: string,
  elapsedMs: number,
): RaceMetrics {
  const attempted = typedText.slice(0, passage.length);
  let correct = 0;

  for (let index = 0; index < attempted.length; index += 1) {
    if (attempted[index] === passage[index]) correct += 1;
  }

  const elapsedMinutes = Math.max(elapsedMs, 1) / 60_000;
  return {
    wpm: Math.round(correct / 5 / elapsedMinutes),
    accuracy: attempted.length === 0 ? 100 : Math.round((correct / attempted.length) * 100),
    elapsedMs: Math.max(0, Math.round(elapsedMs)),
    progress: passage.length === 0 ? 0 : correct / passage.length,
    streak: 0,
    correctCharacters: correct,
    errorCount: attempted.length - correct,
  };
}

export function calculateSlotMetrics(
  typedCharacters: readonly string[],
  passage: string,
  elapsedMs: number,
  streak = 0,
): RaceMetrics {
  let attempted = 0;
  let correct = 0;

  typedCharacters.slice(0, passage.length).forEach((character, index) => {
    if (character === "") return;
    attempted += 1;
    if (character === passage[index]) correct += 1;
  });

  const elapsedMinutes = Math.max(elapsedMs, 1) / 60_000;
  return {
    wpm: Math.round(correct / 5 / elapsedMinutes),
    accuracy: attempted === 0 ? 100 : Math.round((correct / attempted) * 100),
    elapsedMs: Math.max(0, Math.round(elapsedMs)),
    progress: passage.length === 0 ? 0 : attempted / passage.length,
    streak,
    correctCharacters: correct,
    errorCount: attempted - correct,
  };
}

export function isPassageComplete(typedCharacters: readonly string[], passage: string): boolean {
  return (
    passage.length > 0 &&
    typedCharacters.length >= passage.length &&
    passage.split("").every((_, index) => Boolean(typedCharacters[index]))
  );
}

export function setTypedCharacterAt(
  typedCharacters: readonly string[],
  index: number,
  character: string,
): string[] {
  if (index < 0) return [...typedCharacters];
  const next = [...typedCharacters];
  while (next.length <= index) next.push("");
  next[index] = character;
  return next;
}

export function clearTypedCharacterAt(
  typedCharacters: readonly string[],
  index: number,
): string[] {
  if (index < 0 || index >= typedCharacters.length) return [...typedCharacters];
  const next = [...typedCharacters];
  next[index] = "";
  return next;
}

export function normalizeNickname(value: string): string {
  return value.trim().replace(/\s+/g, " ").slice(0, 18);
}

export function nextStreak(currentStreak: number, isCorrect: boolean): number {
  return isCorrect ? currentStreak + 1 : 0;
}

export function getStreakMilestone(streak: number): number | null {
  return streak >= 50 ? 50 : streak >= 30 ? 30 : streak >= 15 ? 15 : null;
}

export function toSparklinePoints(values: readonly number[], width = 240, height = 64): string {
  if (values.length === 0) return "";
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = Math.max(1, max - min);
  return values
    .map((value, index) => {
      const x = values.length === 1 ? width : (index / (values.length - 1)) * width;
      const y = height - ((value - min) / range) * height;
      return `${x},${y}`;
    })
    .join(" ");
}

export function hasNicknameConflict(
  players: readonly PlayerPresence[],
  participantId: string,
  nickname: string,
): boolean {
  const nicknameKey = normalizeNickname(nickname).toLowerCase();
  return players.some(
    (player) =>
      player.participantId !== participantId &&
      normalizeNickname(player.nickname).toLowerCase() === nicknameKey,
  );
}

export function makeRoomCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

export function normalizeRoomCode(value: string): string {
  return value.trim().toUpperCase();
}

export function parseRaceMessage(value: unknown, roomCode: string): RaceMessage | null {
  if (!value || typeof value !== "object") return null;
  const message = value as Partial<RaceMessage>;
  if (
    message.version !== 1 ||
    message.roomCode !== roomCode ||
    typeof message.roundId !== "string" ||
    typeof message.senderId !== "string"
  ) {
    return null;
  }

  if (message.type === "countdown") {
    return typeof message.passage === "string" &&
      message.passage.length <= 280 &&
      (message.raceMode === "finish-first" || message.raceMode === "timed-sprint") &&
      typeof message.startAt === "number" &&
      Number.isFinite(message.startAt)
      ? (message as RaceMessage)
      : null;
  }
  if (message.type === "progress" || message.type === "finish" || message.type === "sprint-end") {
    const metrics = message.metrics;
    if (
      !metrics ||
      typeof metrics.wpm !== "number" ||
      typeof metrics.accuracy !== "number" ||
      typeof metrics.elapsedMs !== "number" ||
      typeof metrics.progress !== "number" ||
      typeof metrics.streak !== "number" ||
      typeof metrics.correctCharacters !== "number" ||
      typeof metrics.errorCount !== "number" ||
      !Number.isFinite(metrics.wpm) ||
      !Number.isFinite(metrics.accuracy) ||
      !Number.isFinite(metrics.elapsedMs) ||
      !Number.isFinite(metrics.progress) ||
      !Number.isFinite(metrics.streak) ||
      !Number.isFinite(metrics.correctCharacters) ||
      !Number.isFinite(metrics.errorCount) ||
      metrics.wpm < 0 ||
      metrics.accuracy < 0 ||
      metrics.accuracy > 100 ||
      metrics.elapsedMs < 0 ||
      metrics.progress < 0 ||
      metrics.progress > 1 ||
      metrics.streak < 0 ||
      metrics.correctCharacters < 0 ||
      metrics.errorCount < 0
    ) {
      return null;
    }
    if (
      (message.type === "finish" || message.type === "sprint-end") &&
      (typeof message.finishedAt !== "number" || !Number.isFinite(message.finishedAt))
    ) {
      return null;
    }
    return message as RaceMessage;
  }
  if (message.type === "replay") return message as RaceMessage;
  return message.type === "emote" &&
    LOBBY_EMOTES.some((emote) => emote === message.text)
    ? (message as RaceMessage)
    : null;
}
