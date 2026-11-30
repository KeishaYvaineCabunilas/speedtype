"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { PupMark } from "@/components/home-screen";
import {
  calculateSlotMetrics,
  clearTypedCharacterAt,
  compareSprintScores,
  getAvatar,
  getPassage,
  getStreakMilestone,
  hasNicknameConflict,
  isPassageComplete,
  LOBBY_EMOTES,
  makeRoomCode,
  normalizeNickname,
  normalizeRoomCode,
  nextStreak,
  parseRaceMessage,
  PASSAGE_CATEGORIES,
  PLAYER_AVATARS,
  ROOM_CODE_PATTERN,
  setTypedCharacterAt,
  toSparklinePoints,
  type PassageCategory,
  type PlayerAvatarId,
  type PlayerPresence,
  type RaceFinish,
  type RaceMessage,
  type RaceMetrics,
  type RaceMode,
  type RoomPhase,
} from "@/lib/game";
import { getSupabaseClient } from "@/lib/supabase";

type PlayerProgress = RaceMetrics & { updatedAt: number };
const FAIRY_TALE_WAITING_STORIES = [
  { title: "Chapter 1 · The Moonlit Bakery", friends: ["🐶", "⭐", "🌙"], line: "A little pup follows a falling star to a moonlit bakery." },
  { title: "Chapter 2 · A New Friend", friends: ["🐶", "🧚", "🐉"], line: "A fairy and a shy dragon help bake a tiny pudding cake." },
  { title: "Chapter 3 · The Sweetest Wish", friends: ["🐶", "🧚", "🐉"], line: "They share the cake and wish on a sky full of stars." },
];

export function RoomGame({ code: rawCode }: { code: string }) {
  const router = useRouter();
  const code = normalizeRoomCode(rawCode);
  const supabase = useMemo(() => getSupabaseClient(), []);
  const [nickname, setNickname] = useState("PuddingPal");
  const [avatar, setAvatar] = useState<PlayerAvatarId>("pompompurin");
  const [category, setCategory] = useState<PassageCategory>("quotes");
  const [raceMode, setRaceMode] = useState<RaceMode>("finish-first");
  const [participantId, setParticipantId] = useState("");
  const [isHost, setIsHost] = useState(false);
  const [players, setPlayers] = useState<PlayerPresence[]>([]);
  const [phase, setPhase] = useState<RoomPhase>("connecting");
  const [notice, setNotice] = useState("");
  const [passage, setPassage] = useState("");
  const [roundId, setRoundId] = useState("");
  const [countdownAt, setCountdownAt] = useState(0);
  const [goVisible, setGoVisible] = useState(false);
  const [typedCharacters, setTypedCharacters] = useState<string[]>([]);
  const [cursorIndex, setCursorIndex] = useState(0);
  const [clockNow, setClockNow] = useState(0);
  const [progress, setProgress] = useState<Record<string, PlayerProgress>>({});
  const [finishes, setFinishes] = useState<Record<string, RaceFinish>>({});
  const [sprintEnds, setSprintEnds] = useState<Record<string, true>>({});
  const [copied, setCopied] = useState(false);
  const [soundEffects, setSoundEffects] = useState(false);
  const [lofiMusic, setLofiMusic] = useState(false);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [wpmHistory, setWpmHistory] = useState<Record<string, number[]>>({});
  const [activeEmote, setActiveEmote] = useState<{ senderId: string; text: string } | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const roundIdRef = useRef("");
  const cursorIndexRef = useRef(0);
  const streakRef = useRef(0);
  const bestStreakRef = useRef(0);
  const lastGraphSampleAtRef = useRef<Record<string, number>>({});
  const audioContextRef = useRef<AudioContext | null>(null);
  const ambientNodesRef = useRef<OscillatorNode[]>([]);
  const ambientTimerRef = useRef<ReturnType<typeof window.setInterval> | null>(null);
  const playerSettingsRef = useRef({ avatar, category, raceMode });
  const soundEffectsRef = useRef(soundEffects);
  const lastBroadcastAt = useRef(0);
  const countdownScheduled = useRef(false);
  const finishedRef = useRef(false);
  const sprintEndedRef = useRef(false);
  const typedCharactersRef = useRef<string[]>([]);
  const playersRef = useRef(players);
  const phaseRef = useRef(phase);

  useEffect(() => {
    setParticipantId(crypto.randomUUID());
    setNickname(normalizeNickname(window.sessionStorage.getItem("pudding-racer:nickname") || "PuddingPal"));
    setIsHost(new URLSearchParams(window.location.search).get("create") === "1");
  }, []);

  useEffect(() => {
    playerSettingsRef.current = { avatar, category, raceMode };
  }, [avatar, category, raceMode]);

  useEffect(() => {
    soundEffectsRef.current = soundEffects;
  }, [soundEffects]);

  useEffect(() => {
    playersRef.current = players;
  }, [players]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const send = useCallback((message: RaceMessage) => {
    const channel = channelRef.current;
    if (!channel) return;
    void channel.send({ type: "broadcast", event: "game", payload: message }).then((status) => {
      if (status !== "ok") setNotice("A live update could not be sent. Check your connection.");
    });
  }, []);

  const trackPresence = useCallback(
    async (
      ready: boolean,
      selectedCategory = playerSettingsRef.current.category,
      selectedAvatar = playerSettingsRef.current.avatar,
      selectedRaceMode = playerSettingsRef.current.raceMode,
    ) => {
      const channel = channelRef.current;
      if (!channel || !participantId) return;
      const status = await channel.track({
        participantId,
        nickname,
        ready,
        host: isHost,
        avatar: selectedAvatar,
        category: selectedCategory,
        raceMode: selectedRaceMode,
      });
      if (status !== "ok") setNotice("Your ready status could not be updated. Please try again.");
    },
    [isHost, nickname, participantId],
  );

  const recordWpmSample = useCallback((playerId: string, wpm: number, force = false) => {
    const now = Date.now();
    if (!force && now - (lastGraphSampleAtRef.current[playerId] || 0) < 900) return;
    lastGraphSampleAtRef.current[playerId] = now;
    setWpmHistory((current) => ({
      ...current,
      [playerId]: [...(current[playerId] || []), wpm].slice(-60),
    }));
  }, []);

  const playSound = useCallback((kind: "click" | "typo" | "finish") => {
    if (!soundEffectsRef.current) return;
    try {
      const audio = audioContextRef.current ?? new AudioContext();
      audioContextRef.current = audio;
      if (audio.state === "suspended") void audio.resume();
      const notes = kind === "finish" ? [523, 659, 784, 1047] : kind === "typo" ? [220, 165] : [780];
      notes.forEach((frequency, index) => {
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        oscillator.type = kind === "click" ? "triangle" : "sine";
        oscillator.frequency.value = frequency;
        const start = audio.currentTime + index * (kind === "finish" ? 0.12 : 0.08);
        gain.gain.setValueAtTime(kind === "click" ? 0.045 : 0.08, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + (kind === "click" ? 0.045 : 0.14));
        oscillator.connect(gain);
        gain.connect(audio.destination);
        oscillator.start(start);
        oscillator.stop(start + 0.15);
      });
    } catch {
      setNotice("Audio is unavailable in this browser.");
    }
  }, []);

  useEffect(() => {
    if (!lofiMusic) {
      if (ambientTimerRef.current !== null) {
        window.clearInterval(ambientTimerRef.current);
        ambientTimerRef.current = null;
      }
      ambientNodesRef.current.forEach((node) => node.stop());
      ambientNodesRef.current = [];
      return;
    }

    try {
      const audio = audioContextRef.current ?? new AudioContext();
      audioContextRef.current = audio;
      if (audio.state === "suspended") void audio.resume();
      const melody = [659.25, 783.99, 880, 783.99, 659.25, 587.33, 659.25, 783.99, 523.25, 659.25, 783.99, 659.25];
      let noteIndex = 0;
      const playNote = () => {
        const start = audio.currentTime + 0.04;
        const envelope = audio.createGain();
        envelope.gain.setValueAtTime(0.0001, start);
        envelope.gain.exponentialRampToValueAtTime(0.004, start + 0.025);
        envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.72);
        envelope.connect(audio.destination);
        const oscillator = audio.createOscillator();
        oscillator.type = "sine";
        oscillator.frequency.value = melody[noteIndex % melody.length];
        noteIndex += 1;
        oscillator.connect(envelope);
        oscillator.onended = () => {
          oscillator.disconnect();
          envelope.disconnect();
          ambientNodesRef.current = ambientNodesRef.current.filter((node) => node !== oscillator);
        };
        ambientNodesRef.current.push(oscillator);
        oscillator.start(start);
        oscillator.stop(start + 0.74);
      };

      playNote();
      ambientTimerRef.current = window.setInterval(playNote, 850);
    } catch {
      setLofiMusic(false);
      setNotice("Soft music is unavailable in this browser.");
    }

    return () => {
      if (ambientTimerRef.current !== null) {
        window.clearInterval(ambientTimerRef.current);
        ambientTimerRef.current = null;
      }
      ambientNodesRef.current.forEach((node) => node.stop());
      ambientNodesRef.current = [];
    };
  }, [lofiMusic]);

  useEffect(() => {
    return () => {
      if (ambientTimerRef.current !== null) window.clearInterval(ambientTimerRef.current);
      ambientNodesRef.current.forEach((node) => node.stop());
      void audioContextRef.current?.close();
    };
  }, []);

  useEffect(() => {
    if (!ROOM_CODE_PATTERN.test(code)) {
      setPhase("error");
      setNotice("That room code is not valid. Room codes use four letters or numbers.");
      return;
    }
    if (!participantId) return;
    if (!supabase) {
      setPhase("error");
      setNotice("Realtime is not configured yet. Add the Supabase URL and anon key to your environment.");
      return;
    }

    let active = true;
    let missingRoomTimer: ReturnType<typeof setTimeout> | undefined;
    const channel = supabase.channel(`typing-racer:${code}`, {
      config: { presence: { key: participantId } },
    });
    channelRef.current = channel;

    const syncPlayers = () => {
      const presence = channel.presenceState<PlayerPresence>();
      const unique = new Map<string, PlayerPresence>();
      Object.values(presence).flat().forEach((player) => {
        if (player.participantId && !unique.has(player.participantId)) {
          unique.set(player.participantId, player);
        }
      });
      const current = Array.from(unique.values()).slice(0, 3);
      const hadOpponent = playersRef.current.some((player) => player.participantId !== participantId);
      const hasOpponent = current.some((player) => player.participantId !== participantId);
      setPlayers(current);
      const hostPlayer = current.find((player) => player.host);
      if (hostPlayer && hostPlayer.category in PASSAGE_CATEGORIES) {
        setCategory(hostPlayer.category);
      }
      if (hostPlayer && (hostPlayer.raceMode === "finish-first" || hostPlayer.raceMode === "timed-sprint")) {
        setRaceMode(hostPlayer.raceMode);
      }

      if (hasNicknameConflict(current, participantId, nickname)) {
        setPhase("error");
        setNotice("Someone in this room already has that nickname. Go back and choose a different one.");
        void channel.untrack();
        return;
      }

      if (current.length > 2) {
        setPhase("error");
        setNotice("This race already has two players. Ask your pal for another room.");
      }
      if (
        hadOpponent &&
        !hasOpponent &&
        (phaseRef.current === "countdown" || phaseRef.current === "racing")
      ) {
        setNotice("Your pal disconnected, so this round has ended.");
        setPhase("results");
      }
    };

    channel.on("presence", { event: "sync" }, syncPlayers);
    channel.on("broadcast", { event: "game" }, ({ payload }) => {
      const message = parseRaceMessage(payload, code);
      if (!message || message.senderId === participantId) return;
      if (message.type === "countdown") {
        roundIdRef.current = message.roundId;
        setRoundId(message.roundId);
        setPassage(message.passage);
        setCountdownAt(message.startAt);
        typedCharactersRef.current = [];
        setTypedCharacters([]);
        cursorIndexRef.current = 0;
        setCursorIndex(0);
        setProgress({});
        setFinishes({});
        setSprintEnds({});
        setWpmHistory({});
        lastGraphSampleAtRef.current = {};
        streakRef.current = 0;
        bestStreakRef.current = 0;
        setStreak(0);
        setBestStreak(0);
        finishedRef.current = false;
        sprintEndedRef.current = false;
        setPhase("countdown");
        setRaceMode(message.raceMode);
        setNotice("");
      } else if (message.type === "progress" && message.roundId === roundIdRef.current) {
        recordWpmSample(message.senderId, message.metrics.wpm);
        setProgress((current) => ({
          ...current,
          [message.senderId]: { ...message.metrics, updatedAt: Date.now() },
        }));
      } else if (message.type === "finish" && message.roundId === roundIdRef.current) {
        recordWpmSample(message.senderId, message.metrics.wpm, true);
        setCelebrating(true);
        window.setTimeout(() => setCelebrating(false), 2600);
        playSound("finish");
        const result: RaceFinish = {
          participantId: message.senderId,
          metrics: message.metrics,
          finishedAt: message.finishedAt,
        };
        setFinishes((current) => current[message.senderId]
          ? current
          : { ...current, [message.senderId]: result });
        setProgress((current) => ({
          ...current,
          [message.senderId]: { ...message.metrics, updatedAt: Date.now() },
        }));
      } else if (message.type === "sprint-end" && message.roundId === roundIdRef.current) {
        recordWpmSample(message.senderId, message.metrics.wpm, true);
        const result: RaceFinish = {
          participantId: message.senderId,
          metrics: message.metrics,
          finishedAt: message.finishedAt,
        };
        setFinishes((current) => current[message.senderId]
          ? current
          : { ...current, [message.senderId]: result });
        setSprintEnds((current) => ({ ...current, [message.senderId]: true }));
        setProgress((current) => ({
          ...current,
          [message.senderId]: { ...message.metrics, updatedAt: Date.now() },
        }));
      } else if (message.type === "replay") {
        roundIdRef.current = message.roundId;
        countdownScheduled.current = false;
        setPhase("lobby");
        setPassage("");
        typedCharactersRef.current = [];
        setTypedCharacters([]);
        cursorIndexRef.current = 0;
        setCursorIndex(0);
        setCountdownAt(0);
        setGoVisible(false);
        setProgress({});
        setFinishes({});
        setSprintEnds({});
        setWpmHistory({});
        lastGraphSampleAtRef.current = {};
        setActiveEmote(null);
        finishedRef.current = false;
        sprintEndedRef.current = false;
        setCountdownAt(0);
        setRoundId(message.roundId);
        setNotice("New round! Both players can ready up when they are set.");
        void trackPresence(false);
      } else if (message.type === "emote") {
        setActiveEmote({ senderId: message.senderId, text: message.text });
        window.setTimeout(() => setActiveEmote(null), 2400);
      }
    });

    channel.subscribe(async (status) => {
      if (!active) return;
      if (status === "SUBSCRIBED") {
        const existing = Object.values(channel.presenceState<PlayerPresence>()).flat();
        const someoneAlreadyHere = existing.some((player) => player.participantId !== participantId);
        const duplicateNickname = hasNicknameConflict(existing, participantId, nickname);

        if (isHost && someoneAlreadyHere) {
          setPhase("error");
          setNotice("That room code is already in use. Go back and create a fresh race.");
          await channel.unsubscribe();
          return;
        }
        if (duplicateNickname) {
          setPhase("error");
          setNotice("Someone in this room already has that nickname. Go back and choose a different one.");
          await channel.unsubscribe();
          return;
        }
        if (!isHost && existing.length >= 2) {
          setPhase("error");
          setNotice("This race already has two players. Ask your pal for another room.");
          await channel.unsubscribe();
          return;
        }

        const trackStatus = await channel.track({
          participantId,
          nickname,
          ready: false,
          host: isHost,
          avatar: playerSettingsRef.current.avatar,
          category: playerSettingsRef.current.category,
          raceMode: playerSettingsRef.current.raceMode,
        });
        if (trackStatus !== "ok") {
          setPhase("error");
          setNotice("Could not join this room. Check your connection and try again.");
          return;
        }
        setPhase("lobby");
        syncPlayers();

        if (!isHost && !existing.some((player) => player.host)) {
          missingRoomTimer = setTimeout(() => {
            const nowPresent = Object.values(channel.presenceState<PlayerPresence>()).flat();
            if (active && !nowPresent.some((player) => player.host)) {
              setPhase("error");
              setNotice("We could not find a host in this room. Check the code or ask for a new invite.");
              void channel.untrack();
            }
          }, 2500);
        }
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        setPhase("error");
        setNotice("The live room connection failed. Check your Supabase settings and internet connection.");
      } else if (status === "CLOSED" && active) {
        setNotice("The room connection closed. Please rejoin the room.");
      }
    });

    return () => {
      active = false;
      if (missingRoomTimer) clearTimeout(missingRoomTimer);
      channelRef.current = null;
      void channel.unsubscribe();
    };
  }, [code, isHost, nickname, participantId, playSound, recordWpmSample, supabase, trackPresence]);

  useEffect(() => {
    if (phase !== "countdown" || !countdownAt) return;
    const update = () => {
      setClockNow(Date.now());
      const remaining = countdownAt - Date.now();
      if (remaining <= 0) {
        setPhase("racing");
        setGoVisible(true);
        window.setTimeout(() => setGoVisible(false), 700);
      }
    };
    const timer = window.setInterval(update, 50);
    update();
    return () => window.clearInterval(timer);
  }, [countdownAt, phase]);

  useEffect(() => {
    if (phase !== "racing") return;
    const timer = window.setInterval(() => setClockNow(Date.now()), 100);
    setClockNow(Date.now());
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    const readyPlayers = players.filter((player) => player.ready);
    if (!isHost || phase !== "lobby") {
      return;
    }
    if (players.length !== 2 || readyPlayers.length !== 2) {
      countdownScheduled.current = false;
      return;
    }
    if (countdownScheduled.current) return;

    countdownScheduled.current = true;
    const timer = window.setTimeout(() => {
      const latest = playersRef.current;
      if (latest.length !== 2 || latest.some((player) => !player.ready)) {
        countdownScheduled.current = false;
        return;
      }

      const nextRoundId = crypto.randomUUID();
      const nextPassage = getPassage(playerSettingsRef.current.category);
      const startAt = Date.now() + 3000;
      roundIdRef.current = nextRoundId;
      setRoundId(nextRoundId);
      setPassage(nextPassage);
      setCountdownAt(startAt);
      typedCharactersRef.current = [];
      setTypedCharacters([]);
      cursorIndexRef.current = 0;
      setCursorIndex(0);
      setProgress({});
      setFinishes({});
      setSprintEnds({});
      setWpmHistory({});
      lastGraphSampleAtRef.current = {};
      streakRef.current = 0;
      bestStreakRef.current = 0;
      setStreak(0);
      setBestStreak(0);
      finishedRef.current = false;
      sprintEndedRef.current = false;
      setPhase("countdown");
      setNotice("");
      send({
        version: 1,
        roomCode: code,
        roundId: nextRoundId,
        senderId: participantId,
        type: "countdown",
        passage: nextPassage,
        startAt,
        raceMode: playerSettingsRef.current.raceMode,
      });
    }, 350);

    return () => {
      window.clearTimeout(timer);
      if (phase !== "lobby") countdownScheduled.current = false;
    };
  }, [code, isHost, participantId, phase, players, send]);

  useEffect(() => {
    if (phase !== "racing" || finishedRef.current) return;
    recordWpmSample(
      participantId,
      calculateSlotMetrics(
        typedCharactersRef.current,
        passage,
        Math.max(0, clockNow - countdownAt),
        streakRef.current,
      ).wpm,
    );
  }, [clockNow, countdownAt, participantId, passage, phase, recordWpmSample]);

  const rawElapsedMs = phase === "racing" || phase === "results"
    ? Math.max(0, clockNow - countdownAt)
    : 0;
  const elapsedMs = raceMode === "timed-sprint"
    ? Math.min(60_000, rawElapsedMs)
    : rawElapsedMs;
  const myMetrics = useMemo(
    () => finishes[participantId]?.metrics ??
      calculateSlotMetrics(typedCharacters, passage, elapsedMs, streak),
    [elapsedMs, finishes, participantId, passage, streak, typedCharacters],
  );

  useEffect(() => {
    if (phase !== "racing" || !passage || !participantId) return;
    const now = Date.now();
    const metrics = calculateSlotMetrics(
      typedCharactersRef.current,
      passage,
      Math.max(0, now - countdownAt),
      streakRef.current,
    );
    const completed = isPassageComplete(typedCharactersRef.current, passage);

    if (completed && !finishedRef.current) {
      finishedRef.current = true;
      const finalMetrics = { ...metrics, progress: 1 };
      recordWpmSample(participantId, finalMetrics.wpm, true);
      setProgress((current) => ({
        ...current,
        [participantId]: { ...finalMetrics, updatedAt: now },
      }));
      const finishMessage: RaceMessage = {
        version: 1,
        roomCode: code,
        roundId,
        senderId: participantId,
        type: "finish",
        metrics: finalMetrics,
        finishedAt: now,
      };
      send(finishMessage);
      setFinishes((current) => ({
        ...current,
        [participantId]: { participantId, metrics: finalMetrics, finishedAt: now },
      }));
      setCelebrating(true);
      window.setTimeout(() => setCelebrating(false), 2600);
      playSound("finish");
      return;
    }

    const wait = Math.max(0, 200 - (now - lastBroadcastAt.current));
    const timer = window.setTimeout(() => {
      lastBroadcastAt.current = Date.now();
      send({
        version: 1,
        roomCode: code,
        roundId,
        senderId: participantId,
        type: "progress",
        metrics,
      });
    }, wait);
    return () => window.clearTimeout(timer);
  }, [code, countdownAt, participantId, passage, phase, playSound, recordWpmSample, roundId, send, typedCharacters]);

  useEffect(() => {
    if (
      phase !== "racing" ||
      raceMode !== "timed-sprint" ||
      !countdownAt ||
      sprintEndedRef.current ||
      clockNow < countdownAt + 60_000
    ) {
      return;
    }

    sprintEndedRef.current = true;
    finishedRef.current = true;
    const finishedAt = countdownAt + 60_000;
    const deadlineMetrics = calculateSlotMetrics(
      typedCharactersRef.current,
      passage,
      60_000,
      streakRef.current,
    );
    const finalMetrics = finishes[participantId]?.metrics ?? deadlineMetrics;
    recordWpmSample(participantId, finalMetrics.wpm, true);
    setClockNow(finishedAt);
    setFinishes((current) => current[participantId]
      ? current
      : {
          ...current,
          [participantId]: { participantId, metrics: finalMetrics, finishedAt },
        });
    setSprintEnds((current) => ({ ...current, [participantId]: true }));
    send({
      version: 1,
      roomCode: code,
      roundId,
      senderId: participantId,
      type: "sprint-end",
      metrics: finalMetrics,
      finishedAt,
    });
  }, [
    clockNow,
    code,
    countdownAt,
    finishes,
    participantId,
    passage,
    phase,
    raceMode,
    recordWpmSample,
    roundId,
    send,
  ]);

  useEffect(() => {
    if (phase !== "racing") return;
    const roundIsComplete = raceMode === "timed-sprint"
      ? Object.keys(sprintEnds).length === 2
      : Object.keys(finishes).length === 2;
    if (!roundIsComplete) return;
    setPhase("results");
  }, [finishes, phase, raceMode, sprintEnds]);

  const ownPlayer = players.find((player) => player.participantId === participantId);
  const opponent = players.find((player) => player.participantId !== participantId);
  const remainingSeconds = countdownAt > 0
    ? Math.max(1, Math.ceil((countdownAt - Date.now()) / 1000))
    : 3;
  const opponentProgress = opponent ? progress[opponent.participantId] : undefined;
  const localProgress: PlayerProgress = { ...myMetrics, updatedAt: Date.now() };
  const finishResults = Object.values(finishes);
  const winner = raceMode === "timed-sprint"
    ? [...finishResults].sort((a, b) => compareSprintScores(b.metrics, a.metrics))[0]
    : [...finishResults].sort((a, b) => a.finishedAt - b.finishedAt)[0];
  const tied = finishResults.length === 2 && (
    raceMode === "timed-sprint"
      ? compareSprintScores(finishResults[0].metrics, finishResults[1].metrics) === 0
      : Math.abs(finishResults[0].finishedAt - finishResults[1].finishedAt) < 100
  );

  async function copyRoomLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/room/${code}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setNotice("Could not copy the invite link. You can still share the room code.");
    }
  }

  function recordCharacter(character: string) {
    if (phase !== "racing" || finishedRef.current || cursorIndexRef.current >= passage.length) return;
    const correct = character === passage[cursorIndexRef.current];
    const nextSweetStreak = nextStreak(streakRef.current, correct);
    streakRef.current = nextSweetStreak;
    setStreak(nextSweetStreak);
    if (correct) {
      bestStreakRef.current = Math.max(bestStreakRef.current, nextSweetStreak);
      setBestStreak(bestStreakRef.current);
      playSound("click");
    } else {
      playSound("typo");
    }
    const next = setTypedCharacterAt(
      typedCharactersRef.current,
      cursorIndexRef.current,
      character,
    );
    typedCharactersRef.current = next;
    setTypedCharacters(next);
    cursorIndexRef.current += 1;
    setCursorIndex(cursorIndexRef.current);
  }

  function clearCharacter(index: number) {
    const next = clearTypedCharacterAt(typedCharactersRef.current, index);
    typedCharactersRef.current = next;
    setTypedCharacters(next);
  }

  function moveCursor(index: number) {
    cursorIndexRef.current = Math.max(0, Math.min(passage.length, index));
    setCursorIndex(cursorIndexRef.current);
  }

  function handleTyping(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (phase !== "racing" || finishedRef.current) return;

    if ((event.ctrlKey || event.metaKey) && ["c", "v", "x"].includes(event.key.toLowerCase())) {
      event.preventDefault();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveCursor(cursorIndexRef.current - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      moveCursor(cursorIndexRef.current + 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      moveCursor(0);
    } else if (event.key === "End") {
      event.preventDefault();
      moveCursor(passage.length);
    } else if (event.key === "Backspace") {
      event.preventDefault();
      const previousIndex = cursorIndexRef.current - 1;
      clearCharacter(previousIndex);
      moveCursor(previousIndex);
    } else if (event.key === "Delete") {
      event.preventDefault();
      clearCharacter(cursorIndexRef.current);
    } else if (event.key === "Enter") {
      event.preventDefault();
      recordCharacter("\n");
    } else if (event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      recordCharacter(event.key);
    }
  }

  function handleTypingInput(event: ChangeEvent<HTMLTextAreaElement>) {
    const input = event.currentTarget.value;
    event.currentTarget.value = "";
    for (const character of Array.from(input)) recordCharacter(character);
  }

  function blockClipboard(event: ClipboardEvent<HTMLTextAreaElement>) {
    event.preventDefault();
  }

  function blockDrop(event: DragEvent<HTMLTextAreaElement>) {
    event.preventDefault();
  }

  function requestReplay() {
    const nextRound = crypto.randomUUID();
    roundIdRef.current = nextRound;
    setRoundId(nextRound);
    const replayMessage: RaceMessage = {
      version: 1,
      roomCode: code,
      roundId: nextRound,
      senderId: participantId,
      type: "replay",
    };
    setPhase("lobby");
    setPassage("");
    typedCharactersRef.current = [];
    setTypedCharacters([]);
    cursorIndexRef.current = 0;
    setCursorIndex(0);
    setProgress({});
    setFinishes({});
    setSprintEnds({});
    setWpmHistory({});
    lastGraphSampleAtRef.current = {};
    streakRef.current = 0;
    bestStreakRef.current = 0;
    setStreak(0);
    setBestStreak(0);
    setCelebrating(false);
    setActiveEmote(null);
    finishedRef.current = false;
    sprintEndedRef.current = false;
    countdownScheduled.current = false;
    setNotice("New round! Both players can ready up when they are set.");
    send(replayMessage);
    void trackPresence(false);
  }

  function sendEmote(text: (typeof LOBBY_EMOTES)[number]) {
    if (phase !== "lobby" && phase !== "results") return;
    const message: RaceMessage = {
      version: 1,
      roomCode: code,
      roundId: roundIdRef.current || "lobby",
      senderId: participantId,
      type: "emote",
      text,
    };
    setActiveEmote({ senderId: participantId, text });
    window.setTimeout(() => setActiveEmote(null), 2400);
    send(message);
  }

  async function leaveRoom() {
    if (channelRef.current) await channelRef.current.untrack();
    router.push("/");
  }

  function retryCreate() {
    if (!isHost) {
      router.push("/");
      return;
    }
    const nextCode = makeRoomCode();
    router.replace(`/room/${nextCode}?create=1`);
  }

  if (phase === "error") {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-5 text-center">
        <PupMark />
        <h1 className="mt-5 text-3xl font-black">Oh crumbs!</h1>
        <p className="mt-3 font-bold text-caramel/70" role="alert">{notice}</p>
        <div className="mt-6 flex gap-3">
          <button className="rounded-xl border-2 border-caramel bg-white px-5 py-3 font-black" onClick={() => router.push("/")}>
            Back home
          </button>
          {isHost && (
            <button className="rounded-xl border-2 border-caramel bg-pudding px-5 py-3 font-black" onClick={retryCreate}>
              Try a new code
            </button>
          )}
        </div>
      </main>
    );
  }

  const isReady = Boolean(ownPlayer?.ready);
  const canType = phase === "racing" && !finishes[participantId];

  return (
    <main className="min-h-screen px-4 pb-8 pt-4 sm:px-8 sm:pt-7">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-5xl flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Link className="flex items-center gap-3" href="/" aria-label="Pudding Pup home">
            <PupMark small />
            <span className="font-rounded text-base font-black leading-tight sm:text-lg">
              Pudding Pup
              <span className="block text-[10px] font-extrabold uppercase tracking-[0.18em] text-caramel/55">
                Typing Racer
              </span>
            </span>
          </Link>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <span className="rounded-full border-2 border-caramel/20 bg-white/80 px-3 py-2 text-xs font-black text-caramel/60">
              ROOM
            </span>
            <span className="rounded-full border-2 border-caramel bg-pudding px-4 py-2 font-mono text-sm font-black tracking-[0.22em]">
              {code}
            </span>
            <button
              aria-label="Copy room invitation link"
              className="rounded-full border-2 border-caramel bg-white px-3 py-2 text-sm font-black hover:bg-blush/30"
              onClick={copyRoomLink}
              type="button"
            >
              {copied ? "Copied!" : "Copy link"}
            </button>
            <button
              aria-pressed={soundEffects}
              className="rounded-full border-2 border-caramel/20 bg-white px-3 py-2 text-xs font-black hover:bg-pudding/30"
              onClick={() => setSoundEffects((enabled) => !enabled)}
              type="button"
            >
              {soundEffects ? "🔔 Sounds on" : "🔕 Sounds"}
            </button>
            <button
              aria-pressed={lofiMusic}
              className="rounded-full border-2 border-caramel/20 bg-white px-3 py-2 text-xs font-black hover:bg-pudding/30"
              onClick={() => setLofiMusic((enabled) => !enabled)}
              type="button"
            >
              {lofiMusic ? "🎶 Music box on" : "🎶 Music box"}
            </button>
          </div>
        </header>

        <section className="mx-auto mt-7 w-full max-w-4xl flex-1">
          {notice && (
            <p className="mb-4 rounded-xl border-2 border-caramel/15 bg-white/80 px-4 py-3 text-center text-sm font-bold text-caramel/75" role="status">
              {notice}
            </p>
          )}
          {activeEmote && (
            <p className="fixed left-1/2 top-20 z-20 -translate-x-1/2 rounded-full border-2 border-caramel bg-blush px-5 py-3 text-lg font-black shadow-bubbly" role="status">
              {players.find((player) => player.participantId === activeEmote.senderId)?.nickname || "A pal"}: {activeEmote.text}
            </p>
          )}

          {phase === "connecting" && (
            <div className="rounded-3xl border-[3px] border-caramel bg-butter p-8 text-center font-black">
              <span className="text-4xl" aria-hidden="true">🐾</span>
              <p className="mt-3">Finding your race room…</p>
            </div>
          )}

          {phase === "lobby" && (
            <div className="rounded-[2rem] border-[3px] border-caramel bg-butter p-5 shadow-[0_7px_0_#5C3A21] sm:p-8">
              <div className="text-center">
                <p className="text-xs font-black uppercase tracking-[0.2em] text-caramel/55">The starting line</p>
                <h1 className="mt-2 text-3xl font-black sm:text-4xl">Ready, set, cozy!</h1>
                <p className="mt-2 text-sm font-bold text-caramel/65">Share the code, then both pals tap ready.</p>
              </div>
              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                <PlayerCard player={ownPlayer} isSelf />
                <PlayerCard player={opponent} />
              </div>
              <div className="mt-6">
                <p className="mb-3 text-center text-xs font-black uppercase tracking-[0.16em] text-caramel/60">
                  Pick your racer
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {PLAYER_AVATARS.map((option) => (
                    <button
                      aria-pressed={avatar === option.id}
                      className={`rounded-2xl border-2 px-2 py-3 text-center transition ${avatar === option.id ? "border-caramel bg-pudding shadow-[0_3px_0_#5C3A21]" : "border-caramel/20 bg-white hover:bg-pudding/30"}`}
                      key={option.id}
                      onClick={() => {
                        setAvatar(option.id);
                        void trackPresence(isReady, category, option.id);
                      }}
                      type="button"
                    >
                      <span className="block text-2xl" aria-hidden="true">{option.emoji}</span>
                      <span className="mt-1 block text-xs font-black">{option.name}</span>
                    </button>
                  ))}
                </div>
              </div>
              {isHost && (
                <label className="mx-auto mt-5 block max-w-sm text-center text-sm font-black">
                  Choose the passage for both racers
                  <select
                    className="mt-2 block w-full rounded-xl border-2 border-caramel/25 bg-white px-3 py-2 font-bold"
                    onChange={(event) => {
                      const nextCategory = event.target.value as PassageCategory;
                      setCategory(nextCategory);
                      void trackPresence(isReady, nextCategory, avatar);
                    }}
                    value={category}
                  >
                    {Object.entries(PASSAGE_CATEGORIES).map(([key, value]) => (
                      <option key={key} value={key}>{value.label} · {value.difficulty}</option>
                    ))}
                  </select>
                </label>
              )}
              {isHost && (
                <label className="mx-auto mt-4 block max-w-sm text-center text-sm font-black">
                  Choose the race style
                  <select
                    className="mt-2 block w-full rounded-xl border-2 border-caramel/25 bg-white px-3 py-2 font-bold"
                    onChange={(event) => {
                      const nextMode = event.target.value as RaceMode;
                      setRaceMode(nextMode);
                      void trackPresence(isReady, category, avatar, nextMode);
                    }}
                    value={raceMode}
                  >
                    <option value="finish-first">First to finish</option>
                    <option value="timed-sprint">60-second sprint · most correct characters wins</option>
                  </select>
                </label>
              )}
              <p className="mt-2 text-center text-xs font-bold text-caramel/55">
                {raceMode === "timed-sprint"
                  ? "At time-up, most correct characters wins; fewer errors breaks a tie."
                  : "Complete the whole passage first to win."}
              </p>
              <div className="mt-6 flex flex-col items-center gap-3">
                <button
                  className={`rounded-2xl border-[3px] border-caramel px-8 py-3 text-lg font-black shadow-[0_4px_0_#5C3A21] transition active:translate-y-1 active:shadow-none ${isReady ? "bg-blush/70" : "bg-pudding hover:-translate-y-0.5"}`}
                  disabled={!ownPlayer}
                  onClick={() => void trackPresence(!isReady)}
                  type="button"
                >
                  {isReady ? "I’m ready! ✓" : "I’m ready!"}
                </button>
                <p className="text-xs font-bold text-caramel/55">
                  {players.length < 2
                    ? "Waiting for your pal to join…"
                    : players.every((player) => player.ready)
                      ? "Both pals are ready! Get those paws poised…"
                      : "Race begins when both players are ready."}
                </p>
              </div>
              <EmoteBar onSend={sendEmote} />
            </div>
          )}

          {(phase === "countdown" || phase === "racing" || phase === "results") && (
            <div className="space-y-4">
              <section aria-label="Race progress" className={`rounded-[2rem] border-[3px] border-caramel bg-butter p-4 shadow-[0_6px_0_#5C3A21] sm:p-6 ${celebrating ? "animate-finish-bounce" : ""}`}>
                <div className="mb-4 flex items-center justify-between">
                  <h1 className="text-lg font-black sm:text-xl">Pudding Pup Speedway</h1>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-caramel/60">
                    {phase === "countdown" ? "Get set!" : phase === "results" ? "Race complete" : "Live race"}
                  </span>
                </div>
                <TrackLane
                  label={`${nickname} (you)`}
                  emoji={getAvatar(avatar).emoji}
                  progress={localProgress.progress}
                  color="bg-pudding"
                  wpm={myMetrics.wpm}
                  streak={streak}
                />
                <TrackLane
                  label={opponent?.nickname || "Your pal"}
                  emoji={getAvatar(opponent?.avatar).emoji}
                  progress={opponentProgress?.progress || 0}
                  color="bg-blush"
                  wpm={opponentProgress?.wpm || 0}
                  streak={opponentProgress?.streak || 0}
                />
              </section>

              <section
                aria-label="Typing passage"
                className="relative min-h-40 cursor-text rounded-[1.8rem] border-[3px] border-caramel bg-white p-5 shadow-[0_5px_0_#5C3A21] focus-within:ring-4 focus-within:ring-pudding/30 sm:p-7"
                onClick={() => canType && textareaRef.current?.focus()}
              >
                <p className="mb-3 text-xs font-black uppercase tracking-[0.12em] text-caramel/50">
                  Type the cozy passage <span className="normal-case tracking-normal">· Tap a character or use arrows to edit</span>
                </p>
                <div aria-hidden="true" className="relative z-[1] whitespace-pre-wrap break-words font-mono text-base font-medium leading-[2] sm:text-lg">
                  {passage.split("").map((character, index) => {
                    const typedCharacter = typedCharacters[index] || "";
                    const hasTyped = typedCharacter !== "";
                    const correct = hasTyped && typedCharacter === character;
                    const active = index === cursorIndex && canType;
                    return (
                      <span
                        className={`${correct ? "rounded bg-emerald-100 text-emerald-800" : hasTyped ? "rounded bg-rose-100 text-rose-800 underline decoration-2" : "text-caramel/70"} ${active ? "rounded bg-pudding/60 text-caramel ring-2 ring-pudding" : ""}`}
                        key={`${index}-${character}`}
                        onClick={() => {
                          if (canType) {
                            moveCursor(index);
                            textareaRef.current?.focus();
                          }
                        }}
                      >
                        {character === " " ? "\u00a0" : character}
                      </span>
                    );
                  })}
                </div>
                {phase === "countdown" && (
                  <div className="absolute inset-0 z-[3] grid place-items-center rounded-[1.65rem] bg-custard/80 text-center" aria-live="assertive">
                    <span className="rounded-2xl border-[3px] border-caramel bg-pudding px-6 py-3 text-3xl font-black shadow-[0_4px_0_#5C3A21]">
                      {remainingSeconds}
                    </span>
                  </div>
                )}
                {goVisible && (
                  <div className="pointer-events-none absolute inset-0 z-[3] grid place-items-center">
                    <span className="rotate-[-4deg] rounded-2xl border-[3px] border-caramel bg-pudding px-7 py-3 text-4xl font-black shadow-[0_5px_0_#5C3A21]">
                      Go!
                    </span>
                  </div>
                )}
                <textarea
                  aria-label="Type the displayed passage"
                  autoCapitalize="off"
                  autoComplete="off"
                  autoCorrect="off"
                  className="typing-capture rounded-[1.5rem]"
                  disabled={!canType}
                  onChange={handleTypingInput}
                  onContextMenu={(event) => event.preventDefault()}
                  onCopy={blockClipboard}
                  onCut={blockClipboard}
                  onDrop={blockDrop}
                  onKeyDown={handleTyping}
                  onPaste={blockClipboard}
                  ref={textareaRef}
                  spellCheck={false}
                  tabIndex={canType ? 0 : -1}
                  value=""
                />
                {!canType && phase === "racing" && (
                  <div className="relative z-[1] mt-4 text-center">
                    <p className="text-sm font-black text-emerald-800" role="status">
                      {raceMode === "timed-sprint"
                        ? sprintEnds[participantId]
                          ? "Time’s up! Waiting for your pal’s final score…"
                          : "All done! Cheer on your pal until the timer ends."
                        : `You finished! ${finishes[opponent?.participantId || ""] ? "Both pups made it!" : "Waiting for your pal…"}`}
                    </p>
                    {raceMode === "timed-sprint" && (
                      <FairyTaleWaitScene />
                    )}
                  </div>
                )}
              </section>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-4">
                <StatPill label="WPM" value={String(myMetrics.wpm)} icon="⚡" />
                <StatPill label="Accuracy" value={`${myMetrics.accuracy}%`} icon="🎯" />
                <StatPill
                  label={raceMode === "timed-sprint" ? "Time left" : "Time"}
                  value={formatTime(raceMode === "timed-sprint" ? Math.max(0, 60_000 - elapsedMs) : elapsedMs)}
                  icon="⏱️"
                />
                <StatPill label="Sweet Streak" value={`${streak} · best ${bestStreak}`} icon="⭐" />
              </div>

              {phase === "results" && (
                <ResultsModal
                  finishes={finishes}
                  players={players}
                  winner={tied ? undefined : winner}
                  tied={tied}
                  raceMode={raceMode}
                  disconnected={players.length < 2}
                  wpmHistory={wpmHistory}
                  onPlayAgain={requestReplay}
                  onSendEmote={sendEmote}
                />
              )}
            </div>
          )}
        </section>

        <footer className="mt-8 flex items-center justify-between border-t border-caramel/10 pt-4 text-xs font-bold text-caramel/50">
          <span>{phase === "connecting" ? "Connecting to the pudding patch…" : "Have fun and type kindly ♡"}</span>
          <button className="rounded-lg px-3 py-2 font-black text-caramel/70 hover:bg-blush/30 hover:text-caramel" onClick={() => void leaveRoom()} type="button">
            Leave room
          </button>
        </footer>
        {celebrating && <CelebrationConfetti />}
      </div>
    </main>
  );
}

function PlayerCard({ player, isSelf = false }: { player?: PlayerPresence; isSelf?: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border-2 border-caramel/20 bg-white/80 p-4">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-pudding/60 text-2xl" aria-hidden="true">
        {isSelf ? "🐶" : player ? "🐕" : "🐾"}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-black">{player?.nickname || (isSelf ? "Joining…" : "Waiting for a pal")}</p>
        <p className="mt-0.5 text-xs font-bold text-caramel/55">
          {isSelf ? "You" : player ? "Your opponent" : "Share the code above"}
        </p>
      </div>
      <span className={`rounded-full px-3 py-1 text-xs font-black ${player?.ready ? "bg-emerald-100 text-emerald-800" : "bg-caramel/5 text-caramel/50"}`}>
        {player?.ready ? "READY" : player ? "NOT READY" : "OPEN"}
      </span>
    </div>
  );
}

function TrackLane({
  label,
  emoji,
  progress,
  color,
  wpm,
  streak,
}: {
  label: string;
  emoji: string;
  progress: number;
  color: string;
  wpm: number;
  streak: number;
}) {
  const clamped = Math.max(0, Math.min(1, progress));
  const milestone = getStreakMilestone(streak);
  return (
    <div className="mb-4 last:mb-0">
      <div className="mb-2 flex items-center justify-between gap-2 text-xs font-black sm:text-sm">
        <span className="truncate">{label}</span>
        <span className="shrink-0 text-caramel/60">{wpm} WPM</span>
      </div>
      <div className="relative h-12 overflow-hidden rounded-full border-2 border-caramel bg-white">
        <div className={`absolute inset-y-0 left-0 rounded-full ${color} opacity-50 transition-[width] duration-300 ease-out`} style={{ width: `${clamped * 100}%` }} />
        <div className="absolute inset-y-0 left-2 right-2 flex items-center">
          <span className="absolute -translate-x-1/2 text-2xl transition-[left] duration-300 ease-out motion-reduce:transition-none" style={{ left: `calc(${clamped * 100}% - ${clamped * 16}px)` }}>
            {milestone && (
              <span className="absolute -left-4 top-1/2 -z-10 -translate-y-1/2 whitespace-nowrap text-sm" aria-label={`${milestone} sweet streak`}>
                ✨⭐✨
              </span>
            )}
            <span className="relative z-10">{emoji}</span>
          </span>
          <span className="absolute right-0 text-xs" aria-hidden="true">🏁</span>
        </div>
      </div>
    </div>
  );
}

function FairyTaleWaitScene() {
  const [storyIndex, setStoryIndex] = useState(0);
  const story = FAIRY_TALE_WAITING_STORIES[storyIndex];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStoryIndex((current) => (current + 1) % FAIRY_TALE_WAITING_STORIES.length);
    }, 3_200);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div
      aria-label="A little animated fairy tale while your pal finishes"
      className="mx-auto mt-4 max-w-md rounded-2xl border-2 border-pudding/60 bg-custard p-4 text-caramel shadow-inner"
    >
      <p className="text-xs font-black uppercase tracking-wider text-caramel/55">A tiny waiting story</p>
      <p className="mt-1 font-black">{story.title}</p>
      <div className="my-2 flex justify-center gap-3 text-3xl" aria-hidden="true">
        {story.friends.map((friend, index) => (
          <span className="animate-bob motion-reduce:animate-none" key={`${storyIndex}-${index}`}>{friend}</span>
        ))}
      </div>
      <p aria-live="polite" className="text-sm font-bold text-caramel/75">{story.line}</p>
    </div>
  );
}

function StatPill({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="rounded-2xl border-2 border-caramel/20 bg-white/90 px-2 py-3 text-center shadow-[0_2px_0_rgb(92_58_33/0.1)] sm:px-4">
      <p className="text-[10px] font-black uppercase tracking-[0.14em] text-caramel/55 sm:text-xs">
        <span aria-hidden="true">{icon} </span>{label}
      </p>
      <p className="mt-1 text-lg font-black sm:text-2xl">{value}</p>
    </div>
  );
}

function ResultsModal({
  finishes,
  players,
  winner,
  tied,
  raceMode,
  disconnected,
  wpmHistory,
  onPlayAgain,
  onSendEmote,
}: {
  finishes: Record<string, RaceFinish>;
  players: PlayerPresence[];
  winner?: RaceFinish;
  tied: boolean;
  raceMode: RaceMode;
  disconnected: boolean;
  wpmHistory: Record<string, number[]>;
  onPlayAgain: () => void;
  onSendEmote: (text: (typeof LOBBY_EMOTES)[number]) => void;
}) {
  const results = Object.values(finishes).sort((a, b) => raceMode === "timed-sprint"
    ? compareSprintScores(b.metrics, a.metrics)
    : a.finishedAt - b.finishedAt);
  return (
    <div className="fixed inset-0 z-10 grid place-items-center bg-caramel/45 p-4" role="presentation">
      <section
        aria-labelledby="results-title"
        aria-modal="true"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[2rem] border-[3px] border-caramel bg-custard p-6 text-center shadow-[0_9px_0_#5C3A21] sm:p-8"
        role="dialog"
      >
        <div className="text-5xl" aria-hidden="true">{disconnected ? "🐾" : tied ? "🤝" : "👑"}</div>
        <h2 className="mt-3 text-3xl font-black" id="results-title">
          {disconnected
            ? "Your pal disconnected"
            : tied
              ? "A perfect tie!"
              : `${players.find((player) => player.participantId === winner?.participantId)?.nickname || "A pup"} ${raceMode === "timed-sprint" ? "wins the sprint!" : "wins!"}`}
        </h2>
        {disconnected ? (
          <p className="mt-1 font-bold text-caramel/65">This round ended early. You can try another or head home.</p>
        ) : !tied ? (
          <p className="mt-1 font-bold text-caramel/65">Beret crown secured. What a speedy pup!</p>
        ) : null}
        <div className="mt-6 space-y-3">
          {results.map((result) => {
            const player = players.find((entry) => entry.participantId === result.participantId);
            return (
              <div className="flex items-center gap-3 rounded-2xl border-2 border-caramel/15 bg-butter p-4 text-left" key={result.participantId}>
                <span className="text-2xl" aria-hidden="true">
                  {result.participantId === winner?.participantId && !tied ? "🎩" : getAvatar(player?.avatar).emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-black">{player?.nickname || "Pudding pal"}</p>
                  <p className="text-xs font-bold text-caramel/60">
                    {result.metrics.wpm} WPM · {result.metrics.accuracy}% accuracy · {formatTime(result.metrics.elapsedMs)}
                  </p>
                  {raceMode === "timed-sprint" && (
                    <p className="text-xs font-black text-caramel/70">
                      {result.metrics.correctCharacters} correct · {result.metrics.errorCount} errors
                    </p>
                  )}
                  <WpmSparkline
                    values={wpmHistory[result.participantId] || [result.metrics.wpm]}
                    label={`${player?.nickname || "Player"} WPM history`}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <button
          className="mt-6 w-full rounded-2xl border-[3px] border-caramel bg-pudding px-5 py-3 text-lg font-black shadow-[0_4px_0_#5C3A21] active:translate-y-1 active:shadow-none"
          onClick={onPlayAgain}
          type="button"
        >
          Play Again
        </button>
        <EmoteBar onSend={onSendEmote} />
      </section>
    </div>
  );
}

function EmoteBar({ onSend }: { onSend: (text: (typeof LOBBY_EMOTES)[number]) => void }) {
  return (
    <div className="mt-5">
      <p className="mb-2 text-center text-xs font-black uppercase tracking-wide text-caramel/55">
        Send a little cheer
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {LOBBY_EMOTES.map((emote) => (
          <button
            className="rounded-full border-2 border-caramel/20 bg-white px-3 py-2 text-xs font-black transition hover:-translate-y-0.5 hover:bg-blush/40"
            key={emote}
            onClick={() => onSend(emote)}
            type="button"
          >
            {emote}
          </button>
        ))}
      </div>
    </div>
  );
}

function WpmSparkline({ values, label }: { values: number[]; label: string }) {
  const points = toSparklinePoints(values);
  return (
    <div className="mt-2">
      <p className="text-[10px] font-black uppercase tracking-wide text-caramel/50">WPM over time</p>
      <svg
        aria-label={label}
        className="mt-1 h-12 w-full overflow-visible"
        role="img"
        viewBox="0 0 240 64"
      >
        <polyline
          fill="none"
          points={points}
          stroke="#D99D08"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="5"
        />
      </svg>
    </div>
  );
}

function CelebrationConfetti() {
  const pieces = Array.from({ length: 22 }, (_, index) => ({
    left: `${(index * 47 + 11) % 100}%`,
    delay: `${(index % 7) * 0.09}s`,
    icon: index % 2 === 0 ? "🎩" : "🍮",
  }));
  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden="true">
      {pieces.map((piece, index) => (
        <span
          className="absolute top-[-2rem] animate-confetti text-xl"
          key={index}
          style={{ left: piece.left, animationDelay: piece.delay }}
        >
          {piece.icon}
        </span>
      ))}
    </div>
  );
}

function formatTime(milliseconds: number): string {
  const seconds = Math.floor(Math.max(0, milliseconds) / 1000);
  return `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
}
