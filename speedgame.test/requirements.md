# Typing Speed Racer — Requirements

## Goal

Build a polished, responsive 1v1 typing-race web game with Next.js App Router and TypeScript. Players create or join short-code rooms, ready up, type the same passage in real time, and see race results. The application should be deployable to Vercel.

## User experience

### Home
- Show the pudding-pup mascot and game title.
- Provide a nickname field prefilled with a cute guest name (for example, `PuddingPal` or `CaramelPup`); allow editing and validate a reasonable length.
- Provide **Create Race** and a room-code field with a **Join Room** action.
- Normalize room codes and give clear feedback for invalid, unavailable, or full rooms.

### Lobby
- Show the four-character room code and a copy-link action that copies a direct invitation URL.
- Show both player nicknames and their ready states; allow each player to ready/unready.
- Start only when both player slots are occupied and ready.
- Synchronize a 3–2–1–Go! countdown so both players begin together.
- Handle a player leaving or disconnecting before the race with a clear status and recoverable lobby state.

### Race
- Randomly select one shared story passage for both players at the start of each round; players do not choose a story or topic.
- Highlight each character as correct, incorrect, or the active cursor position.
- Accept typing locally without waiting for the network. Prevent paste, cut, drag/drop, and other insertion shortcuts into the race input.
- Display live WPM, accuracy, elapsed time, and opponent progress.
- Show two animated progress tracks with each player's selected Sanrio character image moving according to typing progress.
- Throttle progress broadcasts to approximately one update every 200 ms; do not throttle local input or visible local stats.
- Support Classic Sprint, 30/60-second Time Attack, three-mistake Sudden Death, Accuracy Duel, and Word Tug-of-War modes.
- End each mode with a defined outcome if players tie or a player disconnects.

### Results and replay
- Show a results modal with the winner indicated by a beret crown, both players' final WPM and accuracy, and completion time.
- Show each player's WPM sparkline for the race and the player's best Sweet Streak.
- Provide **Play Again** to start a new round in the same room with a fresh shared passage and reset race state.
- Make ties and abandoned/disconnected races understandable rather than presenting a misleading winner.

### Race customization and friendly interactions
- Let each player choose a Sanrio character racer (Hello Kitty, My Melody, Kuromi, Cinnamoroll, Pompompurin, Pochacco, Keroppi, or Badtz-Maru) in the lobby; keep each selection visible on the race track.
- Randomize the story/topic each round and synchronize the shared passage. The host chooses only difficulty and game mode.
- Offer easy / medium / hard passages of 35 / 60 / 90 words. Easy simplifies selected vocabulary and removes capitalization and punctuation; hard uses more challenging vocabulary while preserving story formatting.
- Include public-domain/traditional fairy-tale retellings and original story snippets; do not reproduce modern film adaptations.
- In Time Attack, use one long passage for the selected duration and score completed correct words, then WPM and accuracy.
- In Sudden Death, eliminate a player on their third incorrect character.
- In Accuracy Duel, rank final results by WPM multiplied by accuracy.
- In Word Tug-of-War, each fully correct word pulls a shared pudding marker; five net words wins, otherwise compare final correct-word totals.
- When a player finishes early in Time Attack, lock their typing and show a small animated fairy-tale scene while the other player continues until time-up.
- Allow correction of individual typed characters without shifting the rest of the passage. Finishing the passage advances the race even with typos, and accuracy reflects errors.
- Track consecutive correct keystrokes as a Sweet Streak. Reset it on an error and add sparkling stars behind the avatar at 15, 30, and 50 keystrokes.
- Offer optional, user-controlled typing/typo/finish sounds and a separate very soft, original music-box-style ambience toggle. Audio must be opt-in and require no downloaded audio assets.
- Offer preset lobby and results emotes (Ganbare!, So fast!, Pudding power!, Rematch?) over realtime broadcast; do not add free-text chat.
- Celebrate a finish with a short wobble/bounce and falling berets and pudding cups; respect reduced-motion preferences.

### Shared layout and responsive behavior
- Use a cute header with mascot, game title, and room-code pill/copy-link control when in a room.
- In the race view, stack the track card, rounded passage box, and bubbly WPM/accuracy/time stats.
- Provide a minimal footer with a leave-room action.
- Support narrow mobile screens and desktop layouts, touch-friendly controls, readable text, and reduced-motion preferences.
- Apply the requested warm custard, butter-yellow, golden-yellow, caramel-brown, and strawberry-pink visual palette with bubbly corners, chunky outlines, and a monospace passage.

## Technical requirements
- Use Next.js App Router, TypeScript, and Tailwind CSS.
- Keep dependencies minimal and use a hosted real-time sync service rather than building a custom server. Proposed choice: Supabase Realtime Broadcast and Presence.
- Keep room membership, readiness, countdown, and race lifecycle synchronized; send compact progress updates rather than keystrokes or full room snapshots.
- Treat client-broadcast race state as casual-play synchronization, not cheat-proof or server-authoritative validation.
- Never put a Supabase service-role key in browser code. Use only public client configuration in the browser, with server-side credentials only if a server feature is actually needed.
- Include environment-variable setup instructions and a Vercel deployment path.
- Handle channel errors, duplicate joins, room capacity, reconnects, and stale room state with explicit user feedback.
- Do not persist unnecessary personal data; nicknames and race state are ephemeral.

## Acceptance criteria
- A player can create a room and another player can join it by code or copied URL in separate browser sessions.
- Both players see readiness changes and the synchronized countdown.
- Both players type the identical passage and see their own input immediately alongside live opponent progress.
- Progress updates are rate-limited to about 200 ms, while local typing remains responsive.
- Paste-like insertion is blocked in the race input.
- Results show consistent outcome and metrics, and **Play Again** resets the room for another round.
- Each round's randomly selected story, the host's difficulty, and game mode are synchronized to both players.
- Timed modes stop at the shared deadline and compare correct completed words, then WPM and accuracy.
- Core flows are usable at mobile and desktop viewport sizes.
- The production build passes and the app can be configured for Vercel using documented environment variables.
