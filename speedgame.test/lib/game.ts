export const STORYBOOKS = [
  { id: "random", label: "Random Mix" },
  { id: "goldilocks", label: "Goldilocks and the Three Bears" },
  { id: "snow-white", label: "Snow White and the Seven Dwarfs" },
  { id: "pinocchio", label: "Pinocchio" },
  { id: "cinderella", label: "Cinderella" },
  { id: "alice", label: "Alice's Adventures in Wonderland" },
  { id: "snow-queen", label: "The Snow Queen" },
  { id: "sleeping-beauty", label: "Sleeping Beauty" },
  { id: "little-mermaid", label: "The Little Mermaid" },
  { id: "beauty-and-the-beast", label: "Beauty and the Beast" },
  { id: "aladdin", label: "Aladdin" },
  { id: "hunchback", label: "The Hunchback of Notre-Dame" },
  { id: "hercules", label: "The Labors of Hercules" },
  { id: "mulan", label: "The Ballad of Mulan" },
  { id: "little-red", label: "Little Red Riding Hood" },
  { id: "rapunzel", label: "Rapunzel" },
  { id: "frog-prince", label: "The Frog Prince" },
] as const;

export type StorybookId = (typeof STORYBOOKS)[number]["id"];
export type Difficulty = "easy" | "medium" | "hard";
export const SUDDEN_DEATH_MISTAKE_LIMIT = 3;

export function isSuddenDeathEliminated(mistakes: number): boolean {
  return mistakes >= SUDDEN_DEATH_MISTAKE_LIMIT;
}

export type RaceMode =
  | "classic-sprint"
  | "time-attack-30"
  | "time-attack-60"
  | "sudden-death"
  | "accuracy-duel"
  | "tug-of-war";

export const RACE_MODES: ReadonlyArray<{ id: RaceMode; label: string; description: string }> = [
  { id: "classic-sprint", label: "Classic Sprint", description: "First to finish the story wins." },
  { id: "time-attack-30", label: "Time Attack · 30s", description: "Type as many correct words as you can." },
  { id: "time-attack-60", label: "Time Attack · 60s", description: "Type as many correct words as you can." },
  { id: "sudden-death", label: "Sudden Death", description: "Three mistakes eliminate you." },
  { id: "accuracy-duel", label: "Accuracy Duel", description: "WPM multiplied by accuracy decides the winner." },
  { id: "tug-of-war", label: "Word Tug-of-War", description: "Correct words pull the pudding toward your side." },
];

export const DIFFICULTIES: Record<Difficulty, { label: string; wordCount: number }> = {
  easy: { label: "Easy · 35 words", wordCount: 35 },
  medium: { label: "Medium · 60 words", wordCount: 60 },
  hard: { label: "Hard · 90 words", wordCount: 90 },
};

const STORY_PASSAGES: Record<Exclude<StorybookId, "random">, string> = {
  goldilocks: "One morning, Goldilocks wandered into a quiet cottage in the woods. Inside, she found three bowls of porridge. The first was too hot, the second too cold, and the little bowl was just right. She sat in a small chair, which broke beneath her. Upstairs she tried three beds and fell asleep in the smallest. When the bear family came home, they followed the clues and found Goldilocks. She woke, leapt from the window, and ran home, never to return. The bears repaired the chair and shared breakfast together the next day.",
  "snow-white": "Snow White was a princess with skin as white as snow and hair as dark as ebony. Her jealous stepmother asked a huntsman to take her into the forest, but he let her escape. Snow White found a cottage where seven dwarfs welcomed her and warned her not to open the door to strangers. The queen learned she was alive and came in disguise, first with laces, then a comb, and finally a poisoned apple. Snow White fell into a deathlike sleep. The dwarfs laid her in a glass coffin. A prince carried it away, and a piece of apple slipped free. Snow White awoke, and the queen could trouble her no more.",
  pinocchio: "A woodcarver named Geppetto shaped a little puppet and wished for a child. To his wonder, Pinocchio began to speak and walk. The wooden boy longed for adventure, but each careless choice led him farther from home. A cricket urged him to be honest and brave. Pinocchio listened at last, crossed the sea to rescue Geppetto, and faced danger with a generous heart. His courage mattered more than clever tricks, and his wish to become a real boy came true through kindness. The tale was remembered warmly by everyone in the village.",
  cinderella: "Cinderella worked from dawn until the fire burned low, while her two stepsisters prepared for a royal dance. A kind fairy heard Cinderella's wish and made a coach from a pumpkin, a gown from silver light, and slippers bright as glass. At the palace, Cinderella danced with the prince, but hurried away before midnight. One slipper remained on the steps. The prince searched every home until it fit Cinderella's foot. She forgave the past and chose a future shaped by courage, patience, and hope. The tale was remembered warmly by everyone in the village.",
  alice: "Alice followed a hurried white rabbit down a curious hole and landed in a hall of many doors. A tiny key opened one door onto a bright garden, but Alice was too large to pass through. After a sip from a bottle, she grew small enough, then tall again after a bite of cake. Along the way she met a thoughtful caterpillar and a grinning cat. Alice kept asking questions, even when the answers made little sense, and discovered that wonder is its own kind of adventure. The tale was remembered warmly by everyone in the village.",
  "snow-queen": "A shard from a wicked mirror made Kai's heart cold and carried him far away to the Snow Queen's palace. His friend Gerda set out to find him, crossing gardens and rivers and asking strangers for help. She kept her promise even when the road grew difficult. At last she reached the icy hall and called Kai by name. Her warm tears melted the frozen shard in his eye, and he remembered their friendship. Together they left the palace and traveled home, wiser and glad to see spring.",
  "sleeping-beauty": "At a royal celebration, a wise visitor blessed the baby princess with grace and joy. An angry guest spoke a darker spell: before adulthood, the princess would prick her finger and fall asleep. Another visitor softened the curse so the sleep would one day end. Years passed, and a spindle rested in a lonely tower. The princess touched it and the palace grew still. Around the castle, roses climbed the walls. In time, a brave traveler found a way through, and morning returned to the quiet halls.",
  "little-mermaid": "Beneath the waves, a young mermaid dreamed of the world above. She rescued a prince from a storm and longed to know his world. A sea witch gave her human feet in exchange for her beautiful voice, but warned that every step would hurt. The prince welcomed her as a friend, yet married another. The mermaid's sisters offered a knife that could save her if she harmed him. She refused, leapt into the sea, and became foam upon the waves. Her loving choice began a new journey among the daughters of the air.",
  "beauty-and-the-beast": "A merchant lost his way in winter and found shelter in a quiet castle. He picked a rose for his daughter Belle, and the castle's lonely master asked him to return. Belle came in her father's place and discovered a frightening beast who was also thoughtful and kind. Each day they spoke, read, and learned to trust one another. Belle saw past the beast's rough appearance to his generous heart. Her friendship broke an old enchantment, and the silent castle welcomed its friends home.",
  aladdin: "In a busy city, Aladdin found a sealed lamp hidden in a cave of wonders. When he rubbed its side, a mighty spirit appeared and offered help. Aladdin wished for comfort, but soon learned that riches alone could not earn trust. He used his courage and quick thinking to protect his friends from a greedy sorcerer. At last he freed the spirit from the lamp and chose a life built on honesty. The city's people celebrated, and the old lamp became a reminder to use power wisely. The tale was remembered warmly by everyone in the village.",
  hunchback: "In the great city of Paris, Quasimodo lived high among the bells of Notre-Dame. He knew every tower and listened to the city from above, though few people knew him. During a festival he met Esmeralda, whose kindness and courage stood out in the crowd. When danger came, she helped the people around her instead of turning away. Quasimodo learned that a person's worth is not measured by appearance, and the bells rang out over a city that had begun to see one another more clearly. The tale was remembered warmly by everyone in the village.",
  hercules: "Hercules was famous for strength, but strength alone could not solve every trial. He faced a lion whose hide no arrow could pierce, then tracked a many-headed serpent through a dark marsh. Each task demanded patience as well as muscle. Hercules learned to listen, plan, and ask for help from trusted companions. After many difficult journeys, he returned home wiser than when he had left. The people remembered not only his mighty deeds, but also the courage it took to keep helping others. The tale was remembered warmly by everyone in the village.",
  mulan: "When the emperor called for soldiers, Mulan's family worried because her father was old and frail. Mulan put on his armor and rode to join the army in his place. She trained beside the other soldiers and kept her secret through long marches and cold nights. Her careful plans helped protect the whole company when danger appeared. After peace returned, Mulan came home and laid down her armor. Her family welcomed her with joy, proud of the brave daughter who had acted with love. The tale was remembered warmly by everyone in the village.",
  "little-red": "Little Red Riding Hood carried a basket of bread through the forest to her grandmother. Her mother had asked her to stay on the path, but a smooth-talking wolf stopped her to ask where she was going. The wolf hurried ahead and reached the cottage first. Red noticed that her grandmother looked very unusual and asked careful questions. A nearby woodcutter heard the commotion and came to help. Red learned to trust her good sense, keep to safe paths, and tell her family when something felt wrong.",
  rapunzel: "Rapunzel lived in a tower deep in the forest, where an enchantress kept her hidden. When the enchantress called, Rapunzel let down her long golden hair so she could climb inside. A prince heard Rapunzel singing and visited in secret. When the enchantress discovered them, she cut Rapunzel's hair and sent her far away. The prince fell from the tower and lost his sight. Years later, Rapunzel found him and her tears restored his vision. They returned to his kingdom together and began a new life. Their story reminded the kingdom that hope can outlast sorrow.",
  "frog-prince": "A princess dropped her golden ball beside a deep well, and a frog offered to fetch it. In return, he asked to share her table and friendship. The princess agreed, though she did not expect to see him again. The frog kept his promise and arrived at the palace. The king reminded his daughter to honor her word, so she welcomed the frog kindly. His faithful nature soon became clear, and an enchantment was lifted. The princess learned that patience and kindness can reveal a friend where she least expects one.",
};

const STORY_KEYS = Object.keys(STORY_PASSAGES) as Exclude<StorybookId, "random">[];

const EASY_WORDS: Readonly<Record<string, string>> = {
  cottage: "home",
  curious: "odd",
  discovered: "found",
  enchantment: "spell",
  frightening: "scary",
  generous: "kind",
  journey: "trip",
  jealous: "mean",
  restored: "fixed",
  wandered: "walked",
};

const HARD_WORDS: Readonly<Record<string, string>> = {
  asked: "inquired",
  brave: "courageous",
  bright: "radiant",
  came: "arrived",
  found: "discovered",
  happy: "delighted",
  kind: "compassionate",
  longed: "yearned",
  old: "ancient",
  strange: "peculiar",
  tale: "narrative",
  woke: "awakened",
};

function replacePassageWords(
  passage: string,
  replacements: Readonly<Record<string, string>>,
): string {
  return passage.replace(/\b[A-Za-z]+\b/g, (word) => {
    const replacement = replacements[word.toLowerCase()];
    if (!replacement) return word;
    return word[0] === word[0].toUpperCase()
      ? replacement[0].toUpperCase() + replacement.slice(1)
      : replacement;
  });
}

export const PLAYER_AVATARS = [
  { id: "hello-kitty", name: "Hello Kitty", image: "/avatars/hello-kitty.png" },
  { id: "my-melody", name: "My Melody", image: "/avatars/my-melody.png" },
  { id: "kuromi", name: "Kuromi", image: "/avatars/kuromi.png" },
  { id: "cinnamoroll", name: "Cinnamoroll", image: "/avatars/cinnamoroll.png" },
  { id: "pompompurin", name: "Pompompurin", image: "/avatars/pompompurin.png" },
  { id: "pochacco", name: "Pochacco", image: "/avatars/pochacco.png" },
  { id: "keroppi", name: "Keroppi", image: "/avatars/keroppi.png" },
  { id: "badtz-maru", name: "Badtz-Maru", image: "/avatars/badtz-maru.png" },
] as const;

export type PlayerAvatarId = (typeof PLAYER_AVATARS)[number]["id"];

export const LOBBY_EMOTES = ["Ganbare!", "So fast!", "Pudding power!", "Rematch?"] as const;

export function getPassage(storybook: StorybookId, difficulty: Difficulty): string {
  const storyKey = storybook === "random"
    ? STORY_KEYS[Math.floor(Math.random() * STORY_KEYS.length)]
    : storybook;
  const source = difficulty === "easy"
    ? replacePassageWords(STORY_PASSAGES[storyKey], EASY_WORDS)
    : difficulty === "hard"
      ? replacePassageWords(STORY_PASSAGES[storyKey], HARD_WORDS)
      : STORY_PASSAGES[storyKey];
  const words = source.split(/\s+/);
  const passage = words.slice(0, DIFFICULTIES[difficulty].wordCount).join(" ");
  return difficulty === "easy"
    ? passage.replace(/[.,!?;:]/g, "").toLowerCase()
    : passage;
}

export function getRaceDuration(mode: RaceMode): number | null {
  if (mode === "time-attack-30") return 30_000;
  if (mode === "time-attack-60") return 60_000;
  return null;
}

export function getTugWinner(
  difference: number,
  participantId: string,
  opponentId: string | undefined,
): string | null {
  if (difference >= 5) return participantId;
  if (difference <= -5) return opponentId ?? null;
  return null;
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
  storybook: StorybookId;
  difficulty: Difficulty;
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
  correctWords: number;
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
      storybook: StorybookId;
      difficulty: Difficulty;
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
      type: "eliminate";
      metrics: RaceMetrics;
      winnerMetrics: RaceMetrics;
      finishedAt: number;
    }
  | {
      version: 1;
      roomCode: string;
      roundId: string;
      senderId: string;
      type: "tug-win";
      winnerId: string;
      metrics: RaceMetrics;
      opponentMetrics: RaceMetrics;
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

export function calculateCorrectWords(
  typedCharacters: readonly string[],
  passage: string,
): number {
  const words = Array.from(passage.matchAll(/\S+/g));
  return words.reduce((count, match) => {
    const start = match.index ?? 0;
    const word = match[0];
    const isCompleteAndCorrect = Array.from(word).every(
      (character, offset) => typedCharacters[start + offset] === character,
    );
    return count + Number(isCompleteAndCorrect);
  }, 0);
}

export function compareRaceScores(
  mode: RaceMode,
  left: RaceMetrics,
  right: RaceMetrics,
  leftFinishedAt: number,
  rightFinishedAt: number,
): number {
  if (mode === "time-attack-30" || mode === "time-attack-60") {
    return left.correctWords - right.correctWords ||
      left.wpm - right.wpm ||
      left.accuracy - right.accuracy;
  }
  if (mode === "accuracy-duel") {
    const leftScore = left.wpm * left.accuracy;
    const rightScore = right.wpm * right.accuracy;
    return leftScore - rightScore || left.correctCharacters - right.correctCharacters;
  }
  if (mode === "tug-of-war") {
    return left.correctWords - right.correctWords;
  }
  return rightFinishedAt - leftFinishedAt ||
    left.accuracy - right.accuracy ||
    left.correctCharacters - right.correctCharacters;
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
  const typedCharacters = Array.from(attempted);
  return {
    wpm: Math.round(correct / 5 / elapsedMinutes),
    accuracy: attempted.length === 0 ? 100 : Math.round((correct / attempted.length) * 100),
    elapsedMs: Math.max(0, Math.round(elapsedMs)),
    progress: passage.length === 0 ? 0 : correct / passage.length,
    streak: 0,
    correctCharacters: correct,
    errorCount: attempted.length - correct,
    correctWords: calculateCorrectWords(typedCharacters, passage),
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
    correctWords: calculateCorrectWords(typedCharacters, passage),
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

function isRaceMetrics(value: unknown): value is RaceMetrics {
  if (!value || typeof value !== "object") return false;
  const metrics = value as Partial<RaceMetrics>;
  return (
    typeof metrics.wpm === "number" &&
    Number.isFinite(metrics.wpm) &&
    metrics.wpm >= 0 &&
    typeof metrics.accuracy === "number" &&
    Number.isFinite(metrics.accuracy) &&
    metrics.accuracy >= 0 &&
    metrics.accuracy <= 100 &&
    typeof metrics.elapsedMs === "number" &&
    Number.isFinite(metrics.elapsedMs) &&
    metrics.elapsedMs >= 0 &&
    typeof metrics.progress === "number" &&
    Number.isFinite(metrics.progress) &&
    metrics.progress >= 0 &&
    metrics.progress <= 1 &&
    typeof metrics.streak === "number" &&
    Number.isFinite(metrics.streak) &&
    metrics.streak >= 0 &&
    typeof metrics.correctCharacters === "number" &&
    Number.isFinite(metrics.correctCharacters) &&
    metrics.correctCharacters >= 0 &&
    typeof metrics.errorCount === "number" &&
    Number.isFinite(metrics.errorCount) &&
    metrics.errorCount >= 0 &&
    typeof metrics.correctWords === "number" &&
    Number.isFinite(metrics.correctWords) &&
    metrics.correctWords >= 0
  );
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
      message.passage.length <= 3000 &&
      RACE_MODES.some((mode) => mode.id === message.raceMode) &&
      STORYBOOKS.some((story) => story.id === message.storybook) &&
      (message.difficulty === "easy" || message.difficulty === "medium" || message.difficulty === "hard") &&
      typeof message.startAt === "number" &&
      Number.isFinite(message.startAt)
      ? (message as RaceMessage)
      : null;
  }
  if (
    message.type === "progress" ||
    message.type === "finish" ||
    message.type === "sprint-end" ||
    message.type === "eliminate"
  ) {
    if (!isRaceMetrics(message.metrics)) {
      return null;
    }
    if (
      (message.type === "finish" || message.type === "sprint-end" || message.type === "eliminate") &&
      (typeof message.finishedAt !== "number" || !Number.isFinite(message.finishedAt))
    ) {
      return null;
    }
    if (message.type === "eliminate" && !isRaceMetrics(message.winnerMetrics)) {
      return null;
    }
    return message as RaceMessage;
  }
  if (message.type === "tug-win") {
    return typeof message.winnerId === "string" &&
      typeof message.finishedAt === "number" &&
      Number.isFinite(message.finishedAt) &&
      isRaceMetrics(message.metrics) &&
      isRaceMetrics(message.opponentMetrics)
      ? (message as RaceMessage)
      : null;
  }
  if (message.type === "replay") return message as RaceMessage;
  return message.type === "emote" &&
    LOBBY_EMOTES.some((emote) => emote === message.text)
    ? (message as RaceMessage)
    : null;
}
