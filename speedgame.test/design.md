# Typing Speed Racer — Design

## Product and visual direction

A cozy, playful head-to-head typing game themed around a pudding pup in a beret. The interface should feel warm and tactile without obscuring the passage or competitive feedback.

### Visual system
- Page background: custard cream `#FFFDF5`.
- Cards and surfaces: butter yellow `#FFF8DC`.
- Primary accent: pudding yellow `#FACC15`.
- Text, outlines, and key borders: caramel brown `#5C3A21`.
- Blush highlights: soft strawberry pink.
- Use generous rounded corners, sturdy caramel outlines, soft shadows, and restrained decorative pudding/paw details.
- Use a monospace face for the typing passage and a friendly, highly legible sans-serif for interface text.
- Ensure foreground/background contrast, visible keyboard focus, touch-sized actions, and reduced-motion support.

## Application structure

### Routes and room entry
- `/` — home screen; create a room or join with a code.
- `/room/[code]` — room lobby, race, and results states. A shared room page keeps invitation links simple and lets the client subscribe to the room channel.
- Room code is four uppercase alphanumeric characters, generated with collision checks against active channels where feasible. Treat it as a locator, not an authentication secret.
- Share URL uses the current origin and `/room/[code]`; copy action reports success or failure.

### Main components
- `GameHeader` — mascot, title, optional room-code pill and copy action.
- `HomeScreen` — nickname, create action, and join-by-code form.
- `LobbyPanel` — two player slots, readiness controls, waiting status, and countdown.
- `RaceTrack` — paired progress lanes and animated pudding-pup markers.
- `TypingPassage` — shared text with correct, incorrect, and cursor states; hidden/visually unobtrusive input target suitable for mobile keyboards.
- `LiveStats` — WPM, accuracy, and elapsed time.
- `RaceResults` — accessible modal with winner/tie state, final metrics, and replay action.
- `RoomFooter` — leave-room action and connection status.
- `AvatarPicker` — each player selects a racer; the host selects the shared passage category and race style.
- `EmoteBar`, `WpmSparkline`, and `CelebrationConfetti` — bounded preset interactions and lightweight CSS/SVG visuals.

## State and realtime model

Use the Supabase browser client with Supabase Realtime Presence and Broadcast. Each browser instance gets a random participant ID stored for the lifetime of the room session; nickname is presentation-only.

### Presence
Track participant ID, nickname, ready state, avatar, host status, the host's passage category, and the host's race mode. Limit a room to two active participants and reject nicknames that collide after case-folding and whitespace normalization. A departed participant releases their slot after Presence reports departure; show a reconnect/waiting state rather than leaving a phantom player indefinitely.

### Broadcast event envelope
Every event includes a protocol version, room code, round ID, sender participant ID, and event type. Validate shape and room/round identity before applying an event. Avoid sending typed text or keystrokes; progress consists of character index and derived metrics.

Events:
- `player-state`: nickname and readiness updates.
- `countdown`: shared countdown start time, passage, race mode, and round ID.
- `race-start`: passage ID/content reference and shared start timestamp.
- `progress`: character progress, correct-character/error counts, WPM, accuracy, and elapsed-time sample; throttle to at most one update per 200 ms per sender, with a final update on completion.
- `finish`: completed-passage metrics and finish timestamp.
- `sprint-end`: final metrics at the shared 60-second deadline.
- `play-again`: new round request/state reset.
- `emote`: one of four fixed supportive phrases; no free-text chat payload.

Broadcast is low-latency but not durable or authoritative. Design for honest casual play: both clients validate event shape, use a shared start timestamp, and calculate their own local metrics. If one client initiates a countdown or round transition, peers accept it only when the room membership and current phase allow it. Keep race progress ephemeral; do not claim cheat-proof or server-authoritative timing.

### State machine
`home → lobby(waiting) → lobby(ready) → countdown → racing → results → lobby(ready)`

- Only two participants may occupy player slots.
- The countdown begins after both are present and ready; unready/leave before the start cancels it.
- The race starts against a shared timestamp to reduce client clock drift.
- WPM is based on correctly typed characters divided by elapsed minutes (standard five characters per word); accuracy is correct keystrokes divided by total attempted keystrokes.
- Completing every character position ends the race even when some characters are incorrect; errors affect accuracy rather than blocking the finish.
- Keep each typed character in its passage position so players can move the cursor and correct an earlier typo without shifting or retyping the remaining passage.
- Nicknames are unique within a room, compared case-insensitively after trimming and collapsing whitespace.
- Players pick a racer avatar before readying up. The host chooses the shared passage category from Cozy Quotes, Bakery Recipes, or Fairy Tales.
- Hosts can also choose First to finish or a 60-second timed sprint. Timed results compare correct-character totals first, then fewer errors; an exact score tie is shared.
- In a timed sprint, completing the passage locks that player's input and shows a rotating, animated mini fairy tale while their pal keeps racing.
- Sweet Streak counts consecutive correct character entries, resets on an incorrect entry, and adds avatar sparkles at 15, 30, and 50.
- Results show a compact SVG WPM history for each player. Sample progress locally and from throttled broadcast messages.
- Sound effects and the very soft, synthesized music-box ambience are separate, opt-in browser controls; do not play audio before an explicit user gesture.
- Finish celebrations use short CSS animation and lightweight falling emoji; respect reduced-motion settings. Lobby/results emotes use a fixed allowlist.
- Progress is clamped between zero and passage length. A completed passage emits an immediate final update regardless of throttle timing.
- In First to finish mode, compare completion times for winner/tie after both players finish. In timed mode, wait until each client broadcasts its 60-second final metrics before comparing scores. If a player disconnects during a race, show an opponent-disconnected outcome and permit replay or exit.
- On channel failure/reconnect, rejoin and reconstruct the visible state from Presence and the latest available broadcasts when possible; explain when a race cannot be recovered.

## Responsive interaction details
- Desktop: centered, constrained-width race card with clearly separated player lanes.
- Mobile: single-column stacking, compact header, wrapped stats, passage-sized scrolling if needed, and a large typing target.
- The typing surface accepts normal typing and navigation needed to correct mistakes, but blocks paste, cut, drop, and clipboard insertion shortcuts. Disable browser context-menu paste where practical; do not interfere with ordinary editing keys.
- Announce countdown and result changes accessibly; keep correct/incorrect styling distinguishable beyond color alone.
- Respect `prefers-reduced-motion`; progress avatars can move without continuous decorative animation.

## Deployment and configuration
- Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in local environment and Vercel project settings.
- Enable Supabase Realtime for the project and document any channel access settings required.
- No custom websocket server is required, keeping deployment compatible with Vercel's serverless model.
- Document that broadcast/presence room state is transient and that no database schema is required for the initial version.

## Verification strategy
- Unit-test metric calculations, room-code validation, event parsing, and race-state transitions.
- Test two-client room creation/join, readiness, countdown, progress, finish, and replay using a mocked realtime channel or focused integration harness.
- Verify paste/cut/drop prevention, keyboard input, mobile layout, and reduced-motion behavior.
- Run lint/type checking and a production build; manually verify the configured hosted realtime flow when credentials are available.
