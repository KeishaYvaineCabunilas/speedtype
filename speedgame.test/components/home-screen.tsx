"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { GUEST_NAMES, makeRoomCode, normalizeRoomCode, ROOM_CODE_PATTERN } from "@/lib/game";

export function HomeScreen() {
  const router = useRouter();
  const [nickname, setNickname] = useState("PuddingPal");
  const [roomCode, setRoomCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const saved = window.localStorage.getItem("pudding-racer:nickname");
    if (saved) {
      setNickname(saved);
      return;
    }
    setNickname(GUEST_NAMES[Math.floor(Math.random() * GUEST_NAMES.length)]);
  }, []);

  function rememberName(name: string) {
    const safeName = name.trim().slice(0, 18) || "PuddingPal";
    window.sessionStorage.setItem("pudding-racer:nickname", safeName);
    window.localStorage.setItem("pudding-racer:nickname", safeName);
    return safeName;
  }

  function createRace() {
    rememberName(nickname);
    const code = makeRoomCode();
    router.push(`/room/${code}?create=1`);
  }

  function joinRace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = normalizeRoomCode(roomCode);
    if (!ROOM_CODE_PATTERN.test(code)) {
      setError("Enter a 4-character room code to join your friend.");
      return;
    }
    setError("");
    rememberName(nickname);
    router.push(`/room/${code}`);
  }

  return (
    <main className="min-h-screen px-4 pb-10 pt-5 sm:px-8 sm:pt-8">
      <div className="mx-auto flex max-w-5xl flex-col">
        <header className="flex items-center justify-between gap-3">
          <Link className="flex items-center gap-3" href="/" aria-label="Pudding Pup Typing Racer home">
            <PupMark />
            <span className="font-rounded text-lg font-black leading-tight sm:text-xl">
              Pudding Pup
              <span className="block text-xs font-extrabold uppercase tracking-[0.18em] text-caramel/60">
                Typing Racer
              </span>
            </span>
          </Link>
          <span className="rounded-full border-2 border-caramel/20 bg-white/70 px-3 py-1.5 text-xs font-extrabold text-caramel/70">
            Two pals · one passage
          </span>
        </header>

        <section className="mx-auto mt-12 grid w-full max-w-4xl items-center gap-10 md:mt-20 md:grid-cols-[1.05fr_0.95fr]">
          <div className="text-center md:text-left">
            <div className="mb-5 inline-flex -rotate-2 items-center gap-2 rounded-full border-2 border-caramel bg-blush/50 px-4 py-2 text-sm font-black shadow-[0_3px_0_#5C3A21]">
              <span aria-hidden="true">✨</span> Ready, set, type!
            </div>
            <h1 className="font-rounded text-4xl font-black leading-[1.08] tracking-tight sm:text-6xl">
              A cozy little
              <span className="block text-[#D99D08]">typing race</span>
            </h1>
            <p className="mx-auto mt-5 max-w-md text-base font-bold leading-relaxed text-caramel/70 md:mx-0 md:text-lg">
              Race a friend, tap out a happy quote, and cheer your pudding pups to the finish line.
            </p>
            <div className="mt-8 flex justify-center gap-4 text-4xl md:justify-start" aria-hidden="true">
              <span className="animate-bob">🐶</span>
              <span className="mt-4 text-3xl">🍮</span>
              <span className="animate-bob [animation-delay:200ms]">🐾</span>
            </div>
          </div>

          <div className="rounded-[2rem] border-[3px] border-caramel bg-butter p-5 shadow-[0_8px_0_#5C3A21] sm:p-8">
            <label className="mb-2 block text-sm font-black uppercase tracking-wide text-caramel/75" htmlFor="nickname">
              Your nickname
            </label>
            <input
              id="nickname"
              className="w-full rounded-2xl border-2 border-caramel/25 bg-white px-4 py-3 text-lg font-extrabold outline-none transition focus:border-caramel"
              maxLength={18}
              onChange={(event) => setNickname(event.target.value)}
              placeholder="PuddingPal"
              value={nickname}
            />
            <button
              className="mt-4 w-full rounded-2xl border-[3px] border-caramel bg-pudding px-5 py-4 text-lg font-black shadow-[0_5px_0_#5C3A21] transition hover:-translate-y-0.5 hover:shadow-[0_7px_0_#5C3A21] active:translate-y-1 active:shadow-[0_2px_0_#5C3A21]"
              onClick={createRace}
              type="button"
            >
              <span aria-hidden="true">🏁 </span>Create Race
            </button>

            <div className="my-5 flex items-center gap-3 text-xs font-black uppercase tracking-widest text-caramel/45">
              <span className="h-px flex-1 bg-caramel/20" />
              or join a pal
              <span className="h-px flex-1 bg-caramel/20" />
            </div>

            <form className="flex gap-2" onSubmit={joinRace}>
              <label className="sr-only" htmlFor="room-code">Room code</label>
              <input
                autoCapitalize="characters"
                className="min-w-0 flex-1 rounded-2xl border-2 border-caramel/25 bg-white px-4 py-3 font-mono text-lg font-black uppercase tracking-[0.25em] outline-none focus:border-caramel"
                id="room-code"
                maxLength={4}
                onChange={(event) => {
                  setRoomCode(event.target.value);
                  setError("");
                }}
                placeholder="ABCD"
                value={roomCode}
              />
              <button
                className="rounded-2xl border-2 border-caramel bg-white px-4 py-3 font-black transition hover:bg-blush/30"
                type="submit"
              >
                Join Room
              </button>
            </form>
            {error && <p className="mt-2 text-sm font-bold text-rose-700" role="alert">{error}</p>}
            <p className="mt-5 text-center text-xs font-bold leading-relaxed text-caramel/55">
              Bring a friend and make sure you&apos;re both ready to race.
            </p>
          </div>
        </section>
        <footer className="mt-auto pt-14 text-center text-xs font-bold text-caramel/45">
          Made with extra sprinkles and friendly competition <span aria-hidden="true">♡</span>
        </footer>
      </div>
    </main>
  );
}

export function PupMark({ small = false }: { small?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-2xl border-2 border-caramel bg-pudding shadow-[0_3px_0_#5C3A21] ${small ? "h-10 w-10 text-xl" : "h-12 w-12 text-2xl"}`}
    >
      🐶
    </span>
  );
}
