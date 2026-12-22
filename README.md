# ROOM 404: Who Took My Stuff?

**Everything is missing. Everyone is suspicious. Class starts in five minutes.**

[Play in your browser](https://room404-larpathon.vercel.app) · [64-second demo](https://raw.githubusercontent.com/ah-REE/room404/main/submission/room404-demo.mp4) · [Devpost materials](submission/)

![The title screen of Room 404](submission/thumbnail.jpg)

An illustrated hostel caper for LARPATHON, December 22, 2026. It's 8:55 AM. Your roommates have borrowed things without asking, and a dash to class has become a scavenger hunt. Search the floor, catch moving suspects, bargain for your gear and make it to the exit before attendance.

## Playing

Use a desktop browser with a keyboard. No install, account, or player API key is needed.

| Keys | Action |
| --- | --- |
| WASD / arrows | Walk, choose a dialogue response |
| Shift | Sprint |
| E / Enter | Search, collect, talk or confirm |
| Tab | Backpack, live leads and floor layout |
| Esc | Pause, settings, back out of dialogue |

Start with the backpack by your bed. The power bank can buy back the Gamer's borrowed gear. Alternatively, ring the brass mess bell in the corridor and catch him while he's distracted. Intercept the Athlete before he changes rooms. Search the sparkling furniture, negotiate with the Prankster, and try not to wake the Sleeper. Return lost keys to the Warden for a bonus. Press **E at the east exit** with every required item.

| North | Room 404 | Room 405 | Room 406 |
| --- | --- | --- | --- |
| Center | Corridor | Mess bell | Exit → |
| South | Washroom | Common room | Warden's office |

- **Morning Rush:** 300 seconds, three or four missing items.
- **Hostel Chaos:** four items, shorter stops, faster movement, more incidents, 1.5× points.
- **Daily Challenge:** the date in India seeds the item list and initial assignments. High scores are per day; later decisions can diverge.

Scoring: 250 per required item, 75 for a trade, 50 for a quiet retrieval, 100 for returning keys. A win adds 500 plus five per whole second remaining. Scores and sound preferences live in this browser.

## Local setup

Use Node.js 22.16+ and npm. From a fresh clone:

```sh
npm ci
npm run dev
```

The Vite dev server also handles `POST /api/director`. For live decisions, copy `.env.example` to `.env` and set either `GROQ_API_KEY` or `GEMINI_API_KEY` before starting. Set the corresponding private environment variable on Vercel and redeploy for production. Never use a `VITE_` prefix for credentials.

```sh
npm test
npm run build
# Optional: while the dev server runs on 127.0.0.1:5173, with Chrome installed:
node tests/play.mjs
# Capture a real round with game audio after installing Playwright's recording helper:
npx playwright-core install ffmpeg
node tests/play.mjs --record
```

Deploy the repository root as a Vite project on Vercel. Build command `npm run build`, output `dist`, Node function `api/director.ts`. Static-only hosting or Vite preview runs the local director.

## How it works

- `src/art.ts` and `public/morning.svg`: original vector scenery, portraits, props and title illustration. Phaser renders the floor as one static texture. The player, sprites, tags, items, shadows and effects move independently.
- `src/map.ts`: normalized collision rectangles, sub-stepped player movement, a navigation mesh and line-of-sight path simplification. NPCs use the same walkable space as the player.
- `src/run.ts`: deterministic ownership, trade rules, schedules, mood, trust, time and scoring. An item always has one owner: a searchable spot, a roommate, or the player.
- `src/director.ts`, `src/protocol.ts`, `api/director.ts`: at opening, major interactions and occasional incidents, the game sends structured context and a list of valid choices. The server uses Groq (GPT-OSS 20B) if configured, otherwise Gemini Flash Lite. It asks for an action index and a short line, validates the JSON with Zod and returns the provider name. The client reconstructs eligible actions before accepting a choice. An NPC must physically reach a stash to borrow or hide anything. A player who beats them there keeps the item.
- The director never gets arbitrary movement coordinates or the ability to create items. Pranks are capped; late-game thefts are blocked. Slow, missing or invalid replies use **Local director**. Only accepted model replies display **Groq · Live** or **Gemini · Live**. The model never blocks movement.
- `src/main.ts`, `src/style.css`, `src/audio.ts`: DOM menus and HUD, local persistence and original synthesized Web Audio cues. Fonts are Lilita One, Nunito and Kalam, bundled via Fontsource under the SIL Open Font License.

## Limitations

Desktop keyboard controls; no touch controls, accounts or shared leaderboard. Live decisions need a working server credential and provider quota. The local director is rule-based. Automated decision fixtures verify validation and world effects, not model availability. Scores are local and reset if browser storage is cleared. All modes are available immediately.

## Gameplay

![Bargaining with the Gamer in Room 405](submission/02-trade.jpg)
![The common room and carrom board](submission/04-common-room.jpg)
