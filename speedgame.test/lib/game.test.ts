import { describe, expect, it } from "vitest";
import {
  calculateMetrics,
  calculateSlotMetrics,
  clearTypedCharacterAt,
  compareSprintScores,
  hasNicknameConflict,
  isPassageComplete,
  getStreakMilestone,
  normalizeNickname,
  nextStreak,
  normalizeRoomCode,
  parseRaceMessage,
  PASSAGE_CATEGORIES,
  type PlayerPresence,
  ROOM_CODE_PATTERN,
  setTypedCharacterAt,
  toSparklinePoints,
} from "./game";

describe("calculateMetrics", () => {
  it("calculates WPM, accuracy, elapsed time, and progress", () => {
    expect(calculateMetrics("hello", "hello world", 60_000)).toEqual({
      wpm: 1,
      accuracy: 100,
      elapsedMs: 60_000,
      progress: 5 / 11,
      streak: 0,
      correctCharacters: 5,
      errorCount: 0,
    });
  });

  it("counts incorrect characters in accuracy but not correct progress", () => {
    expect(calculateMetrics("hxllo", "hello", 30_000)).toEqual({
      wpm: 2,
      accuracy: 80,
      elapsedMs: 30_000,
      progress: 4 / 5,
      streak: 0,
      correctCharacters: 4,
      errorCount: 1,
    });
  });

  it("returns a safe zero-time result for an empty input", () => {
    expect(calculateMetrics("", "passage", 0)).toEqual({
      wpm: 0,
      accuracy: 100,
      elapsedMs: 0,
      progress: 0,
      streak: 0,
      correctCharacters: 0,
      errorCount: 0,
    });
  });
});

describe("room code normalization", () => {
  it("trims and uppercases input before validation", () => {
    const code = normalizeRoomCode(" ab2d ");
    expect(code).toBe("AB2D");
    expect(ROOM_CODE_PATTERN.test(code)).toBe(true);
    expect(ROOM_CODE_PATTERN.test("A-B")).toBe(false);
  });
});

describe("fairy-tale passages", () => {
  it("offers fairy tales instead of code snippets", () => {
    expect(PASSAGE_CATEGORIES.fairyTales.label).toBe("Fairy Tales");
    expect(PASSAGE_CATEGORIES.fairyTales.passages.length).toBeGreaterThan(0);
    expect(Object.keys(PASSAGE_CATEGORIES)).not.toContain("code");
  });
});

describe("slot-based typing", () => {
  it("finishes a fully typed passage even when some characters are incorrect", () => {
    expect(isPassageComplete(["h", "x", "l", "l", "o"], "hello")).toBe(true);
    expect(
      calculateSlotMetrics(["h", "x", "l", "l", "o"], "hello", 30_000),
    ).toEqual({
      wpm: 2,
      accuracy: 80,
      elapsedMs: 30_000,
      progress: 1,
      streak: 0,
      correctCharacters: 4,
      errorCount: 1,
    });
  });

  it("keeps a passage incomplete when a character slot is empty", () => {
    expect(isPassageComplete(["h", "", "l"], "hello")).toBe(false);
  });

  it("replaces or clears one character without shifting the remaining passage", () => {
    const typed = ["h", "x", "l", "l", "o"];
    expect(setTypedCharacterAt(typed, 1, "e")).toEqual(["h", "e", "l", "l", "o"]);
    expect(clearTypedCharacterAt(typed, 1)).toEqual(["h", "", "l", "l", "o"]);
  });

  it("normalizes nicknames for duplicate checks", () => {
    expect(normalizeNickname("  Pudding   Pal ")).toBe("Pudding Pal");
    expect(normalizeNickname("PuddingPal").toLowerCase()).toBe(
      normalizeNickname("puddingpal").toLowerCase(),
    );
    const players: PlayerPresence[] = [
      {
        participantId: "player-1",
        nickname: "PuddingPal",
        ready: false,
        host: true,
        avatar: "pompompurin",
        category: "quotes",
        raceMode: "finish-first",
      },
    ];
    expect(hasNicknameConflict(players, "player-2", "puddingpal")).toBe(true);
    expect(hasNicknameConflict(players, "player-2", "CaramelPup")).toBe(false);
    expect(hasNicknameConflict(players, "player-1", "PuddingPal")).toBe(false);
  });

  it("uses correct characters first and fewer errors as the sprint tiebreaker", () => {
    const accurate = calculateMetrics("abcde", "abcde", 60_000);
    const moreErrors = calculateMetrics("abxde", "abcde", 60_000);
    expect(compareSprintScores(accurate, moreErrors)).toBeGreaterThan(0);
    expect(compareSprintScores(moreErrors, accurate)).toBeLessThan(0);
    const sameCorrectFewerErrors = calculateMetrics("ab", "abcde", 60_000);
    const sameCorrectMoreErrors = calculateMetrics("abx", "abcde", 60_000);
    expect(compareSprintScores(sameCorrectFewerErrors, sameCorrectMoreErrors)).toBeGreaterThan(0);
    expect(compareSprintScores(sameCorrectFewerErrors, { ...sameCorrectFewerErrors })).toBe(0);
  });

  it("tracks sweet streak milestones and builds a speed graph", () => {
    expect(nextStreak(14, true)).toBe(15);
    expect(nextStreak(15, false)).toBe(0);
    expect(getStreakMilestone(14)).toBeNull();
    expect(getStreakMilestone(15)).toBe(15);
    expect(getStreakMilestone(30)).toBe(30);
    expect(getStreakMilestone(50)).toBe(50);
    expect(toSparklinePoints([0, 30, 60])).toBe("0,64 120,32 240,0");
    expect(toSparklinePoints([])).toBe("");
  });
});

describe("parseRaceMessage", () => {
  it("accepts a valid message for the current room", () => {
    const message = {
      version: 1,
      roomCode: "ABCD",
      roundId: "round-1",
      senderId: "player-2",
      type: "progress",
      metrics: {
        wpm: 42,
        accuracy: 96,
        elapsedMs: 15_000,
        progress: 0.5,
        streak: 8,
        correctCharacters: 42,
        errorCount: 2,
      },
    };
    expect(parseRaceMessage(message, "ABCD")).toEqual(message);
  });

  it("rejects malformed or cross-room messages", () => {
    expect(parseRaceMessage({ version: 1, roomCode: "WXYZ" }, "ABCD")).toBeNull();
    expect(
      parseRaceMessage(
        {
          version: 1,
          roomCode: "ABCD",
          roundId: "round-1",
          senderId: "player-2",
          type: "unknown",
        },
        "ABCD",
      ),
    ).toBeNull();
  });

  it("accepts a synchronized timed-sprint countdown", () => {
    const message = {
      version: 1,
      roomCode: "ABCD",
      roundId: "round-2",
      senderId: "player-1",
      type: "countdown",
      passage: "A little fox followed a star.",
      startAt: 1_800_000_000_000,
      raceMode: "timed-sprint",
    };
    expect(parseRaceMessage(message, "ABCD")).toEqual(message);
  });
});
