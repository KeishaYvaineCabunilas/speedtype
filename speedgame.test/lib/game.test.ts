import { describe, expect, it } from "vitest";
import {
  calculateMetrics,
  calculateCorrectWords,
  calculateSlotMetrics,
  clearTypedCharacterAt,
  compareRaceScores,
  DIFFICULTIES,
  getPassage,
  getRaceDuration,
  getTugWinner,
  hasNicknameConflict,
  isSuddenDeathEliminated,
  isPassageComplete,
  getStreakMilestone,
  normalizeNickname,
  nextStreak,
  normalizeRoomCode,
  parseRaceMessage,
  RACE_MODES,
  PLAYER_AVATARS,
  SUDDEN_DEATH_MISTAKE_LIMIT,
  type PlayerPresence,
  ROOM_CODE_PATTERN,
  STORYBOOKS,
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
      correctWords: 1,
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
      correctWords: 0,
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
      correctWords: 0,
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
  it("provides easy, medium, and hard lengths with progressively richer text", () => {
    const easy = getPassage("goldilocks", "easy");
    const medium = getPassage("goldilocks", "medium");
    const hard = getPassage("goldilocks", "hard");
    expect(easy.split(/\s+/)).toHaveLength(DIFFICULTIES.easy.wordCount);
    expect(medium.split(/\s+/)).toHaveLength(DIFFICULTIES.medium.wordCount);
    expect(hard.split(/\s+/)).toHaveLength(DIFFICULTIES.hard.wordCount);
    expect(easy).toBe(easy.toLowerCase());
    expect(easy).not.toMatch(/[.,!?;:]/);
    expect(STORYBOOKS.some((story) => story.id === "little-mermaid")).toBe(true);
  });

  it("provides random story passages and supports all game modes", () => {
    expect(getPassage("random", "medium").split(/\s+/)).toHaveLength(60);
    expect(RACE_MODES.map((mode) => mode.id)).toHaveLength(6);
    expect(getRaceDuration("time-attack-30")).toBe(30_000);
    expect(getRaceDuration("time-attack-60")).toBe(60_000);
    expect(getRaceDuration("classic-sprint")).toBeNull();
  });

  it("offers Sanrio racers and allows three mistakes in Sudden Death", () => {
    expect(PLAYER_AVATARS.map((avatar) => avatar.name)).toEqual([
      "Hello Kitty",
      "My Melody",
      "Kuromi",
      "Cinnamoroll",
      "Pompompurin",
      "Pochacco",
      "Keroppi",
      "Badtz-Maru",
    ]);
    expect(PLAYER_AVATARS.every((avatar) => avatar.image.startsWith("/avatars/"))).toBe(true);
    expect(SUDDEN_DEATH_MISTAKE_LIMIT).toBe(3);
    expect(isSuddenDeathEliminated(2)).toBe(false);
    expect(isSuddenDeathEliminated(3)).toBe(true);
  });

  it("provides a 90-word hard passage for every selectable storybook", () => {
    for (const story of STORYBOOKS) {
      expect(getPassage(story.id, "hard").split(/\s+/), story.label).toHaveLength(90);
    }
  });

  it("counts only fully correct words", () => {
    expect(calculateCorrectWords(["c", "a", "t", " ", "d", "o", "g"], "cat dog")).toBe(2);
    expect(calculateCorrectWords(["c", "a", "x", " ", "d", "o", "g"], "cat dog")).toBe(1);
  });

  it("adapts vocabulary and formatting to the selected difficulty", () => {
    const easy = getPassage("goldilocks", "easy");
    const medium = getPassage("goldilocks", "medium");
    const hard = getPassage("goldilocks", "hard");
    expect(easy).toContain("walked");
    expect(easy).not.toMatch(/[A-Z.,!?;:]/);
    expect(medium).toContain("wandered");
    expect(medium).toMatch(/[A-Z]/);
    expect(medium).toMatch(/[.,!?;:]/);
    expect(hard).toContain("arrived");
    expect(hard).toContain("discovered");
  });

  it("ends Tug-of-War at a five-word lead and waits below the threshold", () => {
    expect(getTugWinner(4, "player-1", "player-2")).toBeNull();
    expect(getTugWinner(5, "player-1", "player-2")).toBe("player-1");
    expect(getTugWinner(-5, "player-1", "player-2")).toBe("player-2");
    expect(getTugWinner(-5, "player-1", undefined)).toBeNull();
  });

  it("returns a tie when both players have the same mode score", () => {
    const metrics = calculateMetrics("abcde", "abcde", 60_000);
    expect(compareRaceScores("time-attack-30", metrics, metrics, 0, 0)).toBe(0);
    expect(compareRaceScores("accuracy-duel", metrics, metrics, 0, 0)).toBe(0);
    expect(compareRaceScores("tug-of-war", metrics, metrics, 0, 0)).toBe(0);
    expect(compareRaceScores("classic-sprint", metrics, metrics, 20_000, 20_000)).toBe(0);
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
      correctWords: 0,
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
        storybook: "random",
        difficulty: "easy",
        raceMode: "classic-sprint",
      },
    ];
    expect(hasNicknameConflict(players, "player-2", "puddingpal")).toBe(true);
    expect(hasNicknameConflict(players, "player-2", "CaramelPup")).toBe(false);
    expect(hasNicknameConflict(players, "player-1", "PuddingPal")).toBe(false);
  });

  it("scores time attack by correct words then WPM, accuracy duel by WPM times accuracy, and classic by finish time", () => {
    const accurate = calculateMetrics("abcde", "abcde", 60_000);
    const moreErrors = calculateMetrics("abxde", "abcde", 60_000);
    expect(compareRaceScores("time-attack-60", accurate, moreErrors, 0, 0)).toBeGreaterThan(0);
    expect(compareRaceScores("accuracy-duel", accurate, moreErrors, 0, 0)).toBeGreaterThan(0);
    expect(compareRaceScores("classic-sprint", accurate, moreErrors, 10, 20)).toBeGreaterThan(0);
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
  const metrics = {
    wpm: 42,
    accuracy: 96,
    elapsedMs: 15_000,
    progress: 0.5,
    streak: 8,
    correctCharacters: 42,
    errorCount: 2,
    correctWords: 7,
  };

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
        correctWords: 7,
      },
    };
    expect(parseRaceMessage(message, "ABCD")).toEqual(message);
  });

  it("validates the final metrics carried by Sudden Death and Tug-of-War results", () => {
    const base = {
      version: 1,
      roomCode: "ABCD",
      roundId: "round-1",
      senderId: "player-2",
    };
    expect(
      parseRaceMessage(
        {
          ...base,
          type: "eliminate",
          metrics,
          winnerMetrics: metrics,
          finishedAt: 20_000,
        },
        "ABCD",
      ),
    ).not.toBeNull();
    expect(
      parseRaceMessage(
        {
          ...base,
          type: "tug-win",
          winnerId: "player-2",
          metrics,
          opponentMetrics: metrics,
          finishedAt: 20_000,
        },
        "ABCD",
      ),
    ).not.toBeNull();
    expect(
      parseRaceMessage(
        { ...base, type: "eliminate", metrics, finishedAt: 20_000 },
        "ABCD",
      ),
    ).toBeNull();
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

  it("accepts a synchronized long-passage countdown", () => {
    const message = {
      version: 1,
      roomCode: "ABCD",
      roundId: "round-2",
      senderId: "player-1",
      type: "countdown",
      passage: "A little fox followed a star.",
      startAt: 1_800_000_000_000,
      raceMode: "time-attack-60",
      storybook: "little-mermaid",
      difficulty: "hard",
    };
    expect(parseRaceMessage(message, "ABCD")).toEqual(message);
  });
});
