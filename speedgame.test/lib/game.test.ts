import { describe, expect, it } from "vitest";
import {
  calculateMetrics,
  normalizeRoomCode,
  parseRaceMessage,
  ROOM_CODE_PATTERN,
} from "./game";

describe("calculateMetrics", () => {
  it("calculates WPM, accuracy, elapsed time, and progress", () => {
    expect(calculateMetrics("hello", "hello world", 60_000)).toEqual({
      wpm: 1,
      accuracy: 100,
      elapsedMs: 60_000,
      progress: 5 / 11,
    });
  });

  it("counts incorrect characters in accuracy but not correct progress", () => {
    expect(calculateMetrics("hxllo", "hello", 30_000)).toEqual({
      wpm: 2,
      accuracy: 80,
      elapsedMs: 30_000,
      progress: 4 / 5,
    });
  });

  it("returns a safe zero-time result for an empty input", () => {
    expect(calculateMetrics("", "passage", 0)).toEqual({
      wpm: 0,
      accuracy: 100,
      elapsedMs: 0,
      progress: 0,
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

describe("parseRaceMessage", () => {
  it("accepts a valid message for the current room", () => {
    const message = {
      version: 1,
      roomCode: "ABCD",
      roundId: "round-1",
      senderId: "player-2",
      type: "progress",
      metrics: { wpm: 42, accuracy: 96, elapsedMs: 15_000, progress: 0.5 },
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
});
