# Typing Speed Racer — Tasks

## Phase 1: Foundation
- [x] Inspect the starter workspace and identify existing Next.js, TypeScript, and Tailwind setup.
- [x] Scaffold or adapt the App Router project and install only required dependencies.
- [x] Establish global theme tokens, responsive shell, typography, and shared layout components.
- [x] Add environment-variable validation and setup/deployment documentation for Supabase and Vercel.

## Phase 2: Room and realtime foundation
- [x] Implement nickname handling, room-code generation/validation, create/join flows, and invitation links.
- [x] Implement typed room protocol, Supabase Realtime client, Presence membership, and connection/error states.
- [x] Implement lobby slots, ready/unready behavior, room capacity, and disconnect handling.
- [x] Implement synchronized countdown and round lifecycle with shared passage selection.

## Phase 3: Race experience
- [x] Implement typing input and per-character correct/incorrect/cursor rendering; prevent paste-like insertion.
- [x] Implement local WPM, accuracy, and elapsed-time calculations with focused unit tests.
- [x] Implement 200 ms-throttled progress broadcasts and immediate final progress updates.
- [x] Implement responsive dual progress tracks and animated pudding-pup avatars.

## Phase 4: Results and polish
- [x] Implement results modal, winner/tie/disconnect outcomes, final metrics, and Play Again reset.
- [x] Complete mobile behavior, keyboard focus/accessibility, reduced-motion handling, and error feedback.
- [x] Allow players to finish with typos, correct individual characters without shifting the remaining passage, and reject duplicate room nicknames.
- [x] Add Sanrio racer selection; randomize the shared story each round and let the host select difficulty and game mode.
- [x] Add optional browser-generated typing, typo, finish, and very soft music-box ambience.
- [x] Add Sweet Streak milestones, lobby/results sticker emotes, and finish confetti.
- [x] Add per-player WPM sparkline charts to race results.
- [x] Add long public-domain/traditional storybook passages, randomized per round, and host-selected Easy / Medium / Hard lengths.
- [x] Add Classic Sprint, 30/60-second Time Attack, three-mistake Sudden Death, Accuracy Duel, and Word Tug-of-War modes with synchronized scoring.
- [x] Show an animated mini story after a Time Attack player finishes early.
- [ ] Add or complete automated tests for state transitions and essential room interactions.

## Phase 5: Verification
- [ ] Run linting, type checking, relevant tests, and a production build.
- [ ] Verify desktop/mobile layouts and two-client realtime behavior when Supabase credentials are available.
- [x] Review Vercel deployment configuration and confirm all required setup steps are documented.

The current package versions were upgraded after the initial checks. Rerun the verification tasks with Node.js 22.12 or newer (required by the current test tooling); hosted realtime testing also requires Supabase credentials.
