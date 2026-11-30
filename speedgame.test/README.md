# Pudding Pup Typing Racer

A real-time 1v1 typing race built with Next.js App Router, TypeScript, Tailwind CSS, and Supabase Realtime Presence/Broadcast.

## Game features

- Choose from eight Sanrio racers in the lobby: Hello Kitty, My Melody, Kuromi, Cinnamoroll, Pompompurin, Pochacco, Keroppi, and Badtz-Maru, each shown with its provided character artwork.
- The story is randomized each round; the host picks the difficulty and game mode.
- Story passages target 35 / 60 / 90 words for Easy / Medium / Hard. The selection includes original retellings of traditional and public-domain tales, not modern film adaptations.
- Modes include Classic Sprint, 30- and 60-second Time Attack, three-mistake Sudden Death, Accuracy Duel, and Word Tug-of-War.
- In Time Attack, a player who reaches the end early sees a tiny animated story while their pal finishes the round.
- Correct typos in place by tapping a passage character or using the arrow keys.
- Track a Sweet Streak, optional synthesized sound effects and a very soft music-box ambience, and friendly preset emotes.
- Finish with a celebratory bounce and confetti; review each player's WPM sparkline after the race.
- Solo practice is not included in the current version.

## Run locally

1. Use Node.js 22.12 or newer (required by the current test tooling).
2. Copy `.env.example` to `.env.local`.
3. Add a Supabase project URL and public anon key:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-public-anon-key
   ```

4. In Supabase, make sure Realtime is enabled for your project. This game uses transient Presence and Broadcast channels and does not require a database table.
5. Install dependencies and start the dev server:

   ```bash
   npm install
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) in two browser sessions to test a race.

## Deploy to Vercel

Import the project into Vercel and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the project environment variables. Deploy using the default Next.js build settings. Redeploy after changing environment variables.

Only the Supabase public anon key belongs in browser configuration; never put a service-role key in a `NEXT_PUBLIC_` variable. Room presence and race state are ephemeral. Broadcast is intended for casual friendly play and is not server-authoritative or cheat-proof.

## Notes

- Room codes are four characters and are locators, not secrets. Since room creation uses transient Realtime Presence rather than a database reservation, code collision checks are best-effort.
- Nicknames are presentation-only. The app stores the chosen nickname in the browser's local storage.
- Progress messages contain metrics and character progress, never the typed passage input.
