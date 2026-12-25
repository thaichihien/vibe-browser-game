# Chrono Drifter Remake, Stage 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One finished Đại Việt battle you can play: four fighters against Kim Quy Hồ Lớn, in all four line-ups, with final-quality look, effects, music and sound.

**Architecture:** Page-free rules in `js/rules/` take a command and return ordered events. The view, UI and sound only play those events. The mock-up is the visual target, but its code is rewritten into small modules.

**Tech Stack:** Vanilla ES modules, Three.js 0.160.0 from jsDelivr, Web Audio, Node 22 built-in tests. No build step.

**Spec:** `docs/superpowers/specs/2026-12-25-chrono-drifter-remake-design.md`. Mock-up: https://claude.ai/artifact/M5kGcwF2q85HjXoVhX14oB

## What you get, and what waits

- You get: one complete battle, a start screen, a rules window, win and lose screens, sound settings, and phone and desktop layouts.
- Later stages, each with its own plan after you approve the previous one: the 7-jump run, rewards and saving (2), four more eras and the shop (3), the last four eras and the time boss (4), then balance, ⧗ import and release (5).
- The game is not on the hub until stage 5. Until then you open `games/chrono-drifter-remake/` through the local server. The old game is not touched.

## My calls, please check

- The team is the mock-up's four, since you approved their look: Hưng Đạo Vương (Thép), Sơn Tinh (Mộc), Nữ Xạ Thủ (Sét), Lính Giáo (Kim). Splitting them into two sides comes with the random side in stage 2.
- Only Sơn Tinh and Nữ Xạ Thủ can crack this boss's shield, so whose turn it is matters.
- "Stunned for two turns" means two of your team's turns.
- Rage and energy belong to the whole team.
- Stage 1 builds the four finishers this team needs (Thép, Mộc, Sét, Kim). The other five come with their eras.

## Global Constraints

- Work on branch `feat/chrono-drifter-remake`. Commit once per task, with scope `chrono-remake` and trailer `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`. No session link. No push.
- Run `/verify` right before each commit that contains game code, never for docs-only or tests-only commits.
- No code shared with other games. No script named after ad or tracking words.
- `js/rules/`, `js/data/` and `js/view/framing.js` never touch the page or import Three.js.
- Vietnamese UI copy. Philosopher for titles, Alegreya Sans for the rest, no pixel font.
- Fighters at 1.12 model scale. Boss at the mock-up's size (.98).
- Normal hit at most 0.8 s, finisher at most 1.4 s, with a 2× speed setting. At most one full-screen flash per hit and never three within a second. Reduced motion turns off freezes, flashes and shaking.
- Mute key: `chronoDrifterRemake.muted`.

## Review Focus

- The tab is hidden during an animation: the battle must finish the turn and not hang (Task 5).
- Fast double taps, or keys 1–4 during an animation: exactly one command runs (Task 6).
- Three.js or WebGL is missing, or the graphics context is lost mid-battle: a fallback card appears, never a blank page (Task 3).
- The phone is rotated or the window resized mid-battle: every fighter stays visible and tappable (Task 3).
- The browser refuses audio, or storage is blocked: the battle still plays (Task 7).

## File map

- `index.html`, `style.css`, `js/main.js`: page, screens and turn loop.
- `js/rules/`: `rng.js`, `elements.js`, `lineups.js`, `eras.js`, `battle.js`, `ai.js`.
- `js/data/eras/viet.js`: names, numbers, boss moves and song.
- `js/view/`: `framing.js`, `renderer.js`, `stage.js`, `humans.js`, `bosses.js`, `arenas/viet.js`, `effects.js`, `portraits.js`.
- `js/ui/`: `commands.js`, `turnrow.js`, `plates.js`, `screens.js`.
- `js/sound/`: `synth.js`, `songs.js`, `effects.js`. Also `js/icons.js`.
- `tests/chrono-drifter-remake.test.mjs`.

### Task 1: Battle rules

**Files:** Create `js/rules/rng.js`, `elements.js`, `battle.js`, `js/data/eras/viet.js`; Test `tests/chrono-drifter-remake.test.mjs`

**Interfaces, produced:**
- `createBattle({ era, lineup, seed }) -> state`. State is plain JSON: `{ seed, era, lineup, units, active, energy, rage, guard, rule, over }`, where `over` is `null | 'win' | 'lose'`.
- Unit: `{ id, name, side: 'team'|'foe', el, hp, max, spd, nextAt, shields, shieldMax, stun, weak, intent }`.
- `resolve(state, { type: 'attack'|'skill'|'guard'|'ultimate', target }) -> { state, events }`. It never changes its input, and plays enemy turns until a fighter is active or the battle ends.
- `preview(state, command) -> { ok, reason, hits: [{ id, amount, crit }], shield, order }`.
- `turnOrder(state, count) -> id[]`.
- Event kinds: `move, damage, heal, guard, shield, break, intent, rule, ko, turn, over`. Every event has `kind` and, where relevant, `id`, `amount`, `crit`, `el`.

**Pinned values:**
- Fighter health 100, boss health 380. Attack 18, skill 12, ultimate 55, guard heals 12.
- Skill damage ×1.6 on a listed weakness, ×0.7 if the boss's element resists it, otherwise ×1.
- Energy starts at 2, maximum 5. Attack +1, skill −1. Rage starts at 40, +10 per attack or skill, +15 when the team is struck, and the ultimate spends 100.
- Boss: 3 shields, Thuỷ, weak to Sét and Mộc. Its move Sóng Hồ Dội Lại hits the whole team for 22.
- Speeds: Nữ Xạ Thủ 112, Hưng Đạo Vương 100, Sơn Tinh 92, Lính Giáo 84, boss 190. The boss therefore acts about every second team turn.
- `nextAt` grows by `10000 / spd` after each turn. Ties go to the team, then to list order.

- [ ] Write failing tests: `skill on a weakness removes one shield`, `skill off a weakness removes none`, `third shield cancels the intent and stuns for two team turns`, `shields return to 3 after the stun`, `every hit on a stunned boss is doubled and marked crit`, `guard halves only the next enemy hit and moves the user up one place`, `ultimate is refused below 100 rage`, `skill is refused at 0 energy`, `resolve does not mutate its input`, `same seed and commands give equal events`, `equal nextAt resolves team first`.
- [ ] Write the failing test `preview equals the real damage` over 500 seeded random commands: `assert.deepEqual(preview(s, c).hits, playerHits(resolve(s, c).events))`.
- [ ] Run `node --test tests/chrono-drifter-remake.test.mjs`. Expected: FAIL, module not found.
- [ ] Implement. `preview` and `resolve` must both call one internal `hitAmount(state, attacker, target, type)`.
- [ ] Run again. Expected: PASS. Commit `feat(chrono-remake): battle rules with shields, intent and turn order`.

### Task 2: Line-ups, the Nước dâng rule and difficulty

**Files:** Create `js/rules/lineups.js`, `eras.js`, `ai.js`; Modify `battle.js`; Test the same file

**Interfaces, produced:**
- `LINEUPS = { face, ranks, ring, ridge }`, each `{ name, text, dealt(state), taken(unitIndex) }`.
- `pickLineup(rng, previous) -> key`.
- `RULES.viet` with optional hooks `onBattleStart, onRoundStart, onAction, onBreak, onHeal, onFall`, each `(state, info) -> events`.
- `simplePlayer(state) -> command`: ultimate if ready, skill if it cracks a shield, guard if the next hit would fell someone, otherwise attack.

- [ ] Write failing tests for exact effects: `ranks: third and fourth fighters take 40% less`, `ring: ×1.25 dealt and taken`, `ridge: ×0.8 dealt until the boss is stunned`, `pickLineup never repeats the previous one` over 1000 draws.
- [ ] Write failing tests for water: `each boss action adds 1`, `at 3 a wave adds 14 to the hit and water returns to 0`, `a break lowers water by 1, never below 0`.
- [ ] Write the failing difficulty test: `simplePlayer` wins all four line-ups in 8 to 20 team turns, and attack-only play loses in at least two of them.
- [ ] Implement, then tune only boss health and boss damage until the difficulty test passes. Record the final numbers in the spec.
- [ ] Run the file. Expected: PASS. Commit `feat(chrono-remake): line-ups that change tactics and rising water`.

### Task 3: Page, renderer and framing

**Files:** Create `index.html`, `style.css`, `js/main.js`, `js/view/framing.js`, `renderer.js`, `stage.js`; Test the same file

**Interfaces, produced:**
- `PLACES[lineup] -> { team: [x, z][4], boss: [x, y, z], camera }`, using the mock-up's positions.
- `unitBoxes(lineup, width, height) -> [{ id, x, y, w, h }]` in screen pixels.
- `createStage(canvas) -> { build(battle), play(event) -> Promise, resize(), dispose() }`.

- [ ] Write the failing test `every unit is visible and tappable`: for all four line-ups at 1280×400, 1920×680 and 390×350, every box is inside the view, and each unit has a clear area at least 24 px wide that no other unit covers.
- [ ] Implement framing, then the low-resolution renderer with own-colour outlines (stronger on characters) and the import map pinned to 0.160.0.
- [ ] Add a fallback card for a missing CDN, missing WebGL, `file://` and `webglcontextlost`.
- [ ] Add `?debug`, exposing `window.__cd` with `state`, `setLineup(key)` and `step(ms)`.
- [ ] Check by hand: block the CDN and confirm the card, then resize from desktop to phone and confirm nothing is cut off. Commit `feat(chrono-remake): pixel renderer, framing and fallback card`.

### Task 4: Fighters, boss and arena

**Files:** Create `js/view/humans.js`, `bosses.js`, `arenas/viet.js`, `portraits.js`; Modify `stage.js`

**Interfaces, produced:** `buildHuman(spec)`, `buildBoss(key)` and `buildArena(key, lineup)`, each returning `{ group, update(t), dispose() }`. Fighters and the boss also have `pose(name)` with `idle, strike, cast, guard, hurt, fallen`. `portrait(model) -> canvas`.

- [ ] Build the four fighters, Kim Quy, and the Đình làng arena with its rock ledge, water level and misty mountains.
- [ ] Merge static scenery by material, and release the old arena before building a new one.
- [ ] Check: switch line-ups 12 times through `?debug`. `renderer.info.memory` for geometries and textures must be the same after switches 4 and 12.
- [ ] Compare screenshots of all four line-ups with the mock-up at desktop and phone size. Commit `feat(chrono-remake): Đại Việt fighters, boss and arena`.

### Task 5: Hit effects

**Files:** Create `js/view/effects.js`; Modify `stage.js`

**Interfaces, produced:** `createEffects(stage) -> { play(name, info) -> Promise, warm(), speed }` with names `slash, crit, storm, verdant, forge, steel, shatter, ultimate, guard, wave, ko`.

- [ ] Build the critical hit (freeze, red and cream comic frame, crossing slashes, cracked ground) and the finishers: Sét one huge bolt, Mộc roots, Kim giant gears, Thép a rain of blades.
- [ ] Every wait ends on a wall-clock limit as well as on animation frames, so a hidden tab cannot stop the battle.
- [ ] Call `warm()` when the arena loads, so the first hit does not stutter.
- [ ] Check: hide the tab mid-finisher, return after 5 seconds, and the next command works. Time each effect against the 0.8 s and 1.4 s limits. With reduced motion on, there is no freeze, flash or shake.
- [ ] Commit `feat(chrono-remake): critical, elemental and shield-break effects`.

### Task 6: Battle screen and controls

**Files:** Create `js/icons.js`, `js/ui/commands.js`, `turnrow.js`, `plates.js`, `screens.js`; Modify `main.js`, `style.css`

**Interfaces:** Consumes `preview`, `resolve`, `turnOrder` and `stage.play`. Produces `runCommand(command) -> Promise<boolean>` in `main.js`, which returns `false` while another command is playing.

- [ ] Build the dark command bar with one gold accent, the portrait turn row, the boss plate with slow-draining health, the enemy's next move, and the start, rules, win and lose screens.
- [ ] The first tap or key selects a command and previews the new turn order. A second confirms it. If a skill does not match a weakness, its button says so.
- [ ] Check: ten rapid presses of key 1 run exactly one command. At 1280×800 all four commands show without scrolling. At 390×900 they form a 2×2 grid with no sideways scroll.
- [ ] Commit `feat(chrono-remake): command bar, turn row and battle screens`.

### Task 7: Music and sound

**Files:** Create `js/sound/synth.js`, `songs.js`, `effects.js`; Modify `main.js`, `screens.js`

**Interfaces, produced:** `createSound() -> { start(), song(key), tension(0 | 1 | 2), hit(name), volume(kind, 0..1), mute(on) }`. Every method is safe to call when audio is unavailable.

- [ ] Compose the Đại Việt song in three layers (calm, fighting, boss below 40% health), plus a sound for each effect in Task 5.
- [ ] Add separate music and effects sliders and one mute button. Start audio on the first press.
- [ ] Check: with `AudioContext` removed and `localStorage` throwing, a full battle still plays to the end. Commit `feat(chrono-remake): layered Đại Việt music and battle sounds`.

### Task 8: Stage check and your playtest

- [ ] Run `node --test 'tests/*.test.mjs'`. Expected: all pass, including the old game's tests.
- [ ] Play one full battle per line-up on desktop and phone size with no console errors.
- [ ] Hand over to you to judge look, difficulty, speed on your computer, and sound by ear. Your notes are fixed before the stage 2 plan is written.

## Before Task 1

- [ ] Create the branch, save this plan as `docs/superpowers/plans/2026-12-25-chrono-drifter-remake-stage1.md`, and commit it together with the design doc.
