export const PASSAGES = [
  "A tiny pudding pup naps beneath the warm afternoon sun.",
  "Kindness is a little treat you can share every day.",
  "The sleepy puppy found a golden beret by the garden gate.",
  "Slow paws, soft clouds, and one very important snack.",
  "const cozy = true;\nwhile (cozy) { shareTreats(); wagTail(); }",
];

export const GUEST_NAMES = ["PuddingPal", "CaramelPup", "BiscuitBean", "MochiMutt"];
export const ROOM_CODE_PATTERN = /^[A-Z0-9]{4}$/;

export type RoomPhase = "connecting" | "lobby" | "countdown" | "racing" | "results" | "error";

export type PlayerPresence = {
  participantId: string;
  nickname: string;
  ready: boolean;
  host: boolean;
};

export type RaceMetrics = {
  wpm: number;
  accuracy: number;
  elapsedMs: number;
  progress: number;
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
      type: "replay";
    };

export type RaceFinish = {
  participantId: string;
  metrics: RaceMetrics;
  finishedAt: number;
};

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
  };
}

export function calculateSlotMetrics(
  typedCharacters: readonly string[],
  passage: string,
  elapsedMs: number,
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
      typeof message.startAt === "number" &&
      Number.isFinite(message.startAt)
      ? (message as RaceMessage)
      : null;
  }
  if (message.type === "progress" || message.type === "finish") {
    const metrics = message.metrics;
    if (
      !metrics ||
      typeof metrics.wpm !== "number" ||
      typeof metrics.accuracy !== "number" ||
      typeof metrics.elapsedMs !== "number" ||
      typeof metrics.progress !== "number" ||
      !Number.isFinite(metrics.wpm) ||
      !Number.isFinite(metrics.accuracy) ||
      !Number.isFinite(metrics.elapsedMs) ||
      !Number.isFinite(metrics.progress) ||
      metrics.wpm < 0 ||
      metrics.accuracy < 0 ||
      metrics.accuracy > 100 ||
      metrics.elapsedMs < 0 ||
      metrics.progress < 0 ||
      metrics.progress > 1
    ) {
      return null;
    }
    if (
      message.type === "finish" &&
      (typeof message.finishedAt !== "number" || !Number.isFinite(message.finishedAt))
    ) {
      return null;
    }
    return message as RaceMessage;
  }
  return message.type === "replay" ? (message as RaceMessage) : null;
}
