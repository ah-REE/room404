# ROOM 404: Who Took My Stuff?

**Everything is missing. Everyone is suspicious. Class starts in five minutes.**

[Play in your browser](https://room404-larpathon.vercel.app) · [77-second demo](https://room404-larpathon.vercel.app/demo.mp4) · [Devpost materials](submission/)

![The title screen of Room 404](submission/thumbnail.jpg)

An illustrated hostel caper for LARPATHON, December 22, 2026. It's 8:55 AM and the guy in the red cap is already halfway out the door with your stuff. Catch him, win a timing duel, send a flying pillow back to its owner and slip past the Warden before attendance.

## Playing

Use a keyboard, mouse or touchscreen. Click or tap the floor to run, a sparkle to search or a roommate to approach. The action prompts, dash, pillow and duel controls are clickable. No install, account, or player API key is needed.

| Keys | Action |
| --- | --- |
| WASD / arrows | Walk, choose a dialogue response |
| Shift | Sprint. The Warden may chase you in the corridor. |
| Space | Dash, snatch a carried item, deflect a pillow or hit the green zone in Lag Spike |
| F | Throw a pillow at the target shown beside your ammo |
| E / Enter | Search, collect, talk or confirm |
| Tab | Backpack, live leads and floor layout |
| Esc | Pause, settings, back out of dialogue |

**First move:** press Space when the red cap is in the gold ring. Successful steals and pillow counters recharge the dash instantly. Otherwise it recharges in 1.55 seconds. If you miss a runner, follow him until he stops for breath, then use E.

**Pick your route:** beat the Gamer at Lag Spike (three timed hits), trade him the spare power bank from your backpack, or ring the brass mess bell in the corridor for a 15-second distraction. The bell also calls off the Warden. Search sparkling furniture in the room suggested by your leads. Return lost keys for a bonus. Press **E at the east exit** with every required item.

**Pillow payback:** tag all four roommates with throws or counters. A hit stuns a roommate for two seconds, and a well-placed throw can send the Warden home. Pack a missing item for another throw or search a bed to refill all three. Tab tracks who you still need to hit for the optional bonus.

| North | Room 404 | Room 405 | Room 406 |
| --- | --- | --- | --- |
| Center | Corridor | Mess bell | Exit → |
| South | Washroom | Common room | Warden's office |

- **Morning Rush:** 300 seconds, four missing items.
- **Hostel Chaos:** 90 seconds, four items, faster runners, more pillows, 1.5× points.
- **Daily Challenge:** the date in India seeds the item list and initial assignments. High scores are per day; later decisions can diverge.

**S rank** means escaping in 40 seconds or less with no hits. A pillow costs 5 seconds and detention costs 10. Both break your streak. Snatching an item, countering a pillow and dashing past the Warden earn 100, 125 and 150 bonus points respectively. Chain moves within eight seconds for up to 100 extra per move.

Each required item earns 250 points. A perfect duel pays 200, a duel with misses 100, a trade 75, a quiet retrieval 50 and returning keys 100. Pillow payback earns 75 per new target and 500 for the fourth. A win adds 500 plus five per whole second remaining. Scores and sound preferences live in this browser.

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
- `src/arcade.ts`: dash targeting, projectile reflection, the Warden's pursuit, streaks and rank. A directed pillow raid sends a roommate through the hostel to get line of sight before winding up a throw.
- `src/director.ts`, `src/protocol.ts`, `api/director.ts`: at opening, major interactions and occasional incidents, the game sends structured context and a list of valid choices. The server uses Groq (GPT-OSS 20B) if configured, otherwise Gemini Flash Lite. It asks for an action index and a short line, validates the JSON with Zod and returns the provider name. The client reconstructs eligible actions before accepting a choice. An NPC must physically reach a stash to borrow or hide anything. A player who beats them there keeps the item.
- The director never gets arbitrary movement coordinates or the ability to create items. Pranks are capped; late-game thefts are blocked. Slow, missing or invalid replies use **Local director**. Only accepted model replies display **Groq · Live** or **Gemini · Live**. The model never blocks movement.
- `src/main.ts`, `src/style.css`, `src/audio.ts`: DOM menus and HUD, local persistence and original synthesized Web Audio effects and music. The score speeds up in a chase. Fonts are Lilita One, Nunito and Kalam, bundled via Fontsource under the SIL Open Font License.

## Limitations

Landscape gives the widest view. Live decisions need a working server credential and provider quota. The local director is rule-based. Automated decision fixtures verify validation and world effects, not model availability. Scores are local and reset if browser storage is cleared. All modes are available immediately.

## Gameplay

![Parrying a pillow in Room 404](submission/01-parry.jpg)
![Playing Lag Spike with the Gamer](submission/02-duel.jpg)
![Dashing past the Warden to catch the Athlete](submission/03-chase.jpg)
