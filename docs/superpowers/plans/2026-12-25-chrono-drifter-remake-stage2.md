# Chrono Drifter Remake, Stage 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every kind of battle in Đại Việt: fighters with full move sets, both sides playable, groups of up to eight per side, and ten of the old game's battle types.

**Architecture:** The battle engine stops assuming "four fighters against one boss". Units on both sides carry the same kind of move list, and the computer plays whichever side the player is not on. An encounter generator builds the two teams from a battle type. View and UI still only play back ordered events.

**Tech Stack:** Vanilla ES modules, Three.js 0.160.0 from jsDelivr, Web Audio, Node 22 built-in tests. No build step.

**Spec:** `docs/superpowers/specs/2026-12-25-chrono-drifter-remake-design.md`, as amended after the comparison with the old game.

## What you get, and what waits

- You get: random battles in Đại Việt where the battle type, your side and the line-up change every time, sometimes with you as the boss.
- Song quái waits for stage 3, because it needs a boss from a second era.
- The 7-jump run, rewards, reveal, events, stats and saving are stage 3. Until then each battle stands alone.

## My calls, please check

- **Six commands instead of four:** a basic attack, three skills, Đỡ and an ultimate, each card under the move's own name. The console keeps the old game's layout, as the user asked: moves on the left, four to a row, and the battle log always open on the right. On phones the cards are 2×3 and the log sits below. Khắc hệ stops being a button and becomes what happens when a skill hits a weakness.
- **Sides:** "Quân dân Đại Việt" keeps your four approved characters (Hưng Đạo Vương, Sơn Tinh, Nữ Xạ Thủ, and Lính Giáo as the ordinary soldier). "Thuỷ tộc" is new: Thuỷ Tinh, Long Nữ, Giải Thần, and Binh Tôm Càng as the soldier. Kim Quy fights for either.
- **Effects always land.** The old game's 50 to 85% chances are gone, so the preview is never wrong.
- **Crowds are faster and simpler:** soldiers have less health, and their blows take at most half a second, so an 8-on-8 round does not drag.
- **Stage 1 balance changes**, because fighters gain skills. The boss battle is retuned to the same length, 10 to 20 of your turns.

## Global Constraints

- Work on branch `feat/chrono-drifter-remake`. Commit once per task, with scope `chrono-remake` and trailer `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`. No session link. No push.
- Run `/verify` right before each commit that contains game code, never for docs-only or tests-only commits.
- No code shared with other games. No script named after ad or tracking words.
- `js/rules/`, `js/data/` and `js/view/framing.js` never touch the page or import Three.js.
- Vietnamese UI copy. No pixel font. Fighters 1.12 model scale, or .9 when a side has more than four. Boss .98.
- Normal hit at most 0.8 s, soldier hit at most 0.5 s, finisher at most 1.4 s. Reduced motion rules as in stage 1.
- `preview()` and `resolve()` share one code path. No hidden dice in any command.

## Review Focus

- Eight against eight on a 390 px phone: every living enemy can still be tapped or reached with the arrows (Task 5).
- A target dies or becomes untargetable (taunt) between preview and confirm: the command is refused or retargeted visibly, never spent on nothing (Tasks 1 and 6).
- Every fighter on a side is stunned or silenced at once: turns still advance and the battle cannot freeze (Task 1).
- You are the boss, and your own shields break: you lose turns, and the screen says why (Tasks 3 and 6).
- An eight-on-eight battle on a weak phone: graphics memory stays flat across jumps and soldiers share geometry (Task 5).

## File map

- New: `js/rules/moves.js` (skill kinds, costs, Vietnamese descriptions), `js/rules/effects.js` (timed states), `js/rules/formats.js` (battle types), `js/rules/encounter.js` (generator), `js/ui/targets.js` (choosing a target).
- Changed: `js/rules/battle.js`, `ai.js`, `beats.js`, `log.js`, `profile.js`, `js/data/eras/viet.js`, `js/view/framing.js`, `stage.js`, `humans.js`, `effects.js`, `js/ui/commands.js`, `plates.js`, `turnrow.js`, `js/main.js`, `style.css`, `js/sound/effects.js`.
- Tests: `tests/chrono-drifter-remake.test.mjs`.

### Task 1: Move sets and timed effects

**Interfaces, produced:**
- Move: `{ id, kind, name, el, cost, target: 'foe'|'ally'|'self'|'foes'|'allies', pow, ... }`. `MOVE_KINDS` lists the 24 kinds of the spec.
- Command: `{ type: 'attack'|'skill'|'guard'|'ultimate', slot: 0|1|2, target }`.
- `legalTargets(state, command) -> id[]`, which respects taunt. `preview(state, command)` adds `effects: [{ id, name, turns }]`, and `ok: false, reason: 'target'` for an illegal target.
- `unit.effects: [{ key, amount, turns }]`, counted down at the end of that unit's own turn.

- [ ] Write one failing test per move kind, asserting its exact result, for example `drain heals half of the damage dealt`, `execute doubles damage below 30% health`, `taunt limits legalTargets to the taunter`, `mark makes the next hit critical`.
- [ ] Write failing tests: `an effect lasts exactly its number of turns`, `stun and silence cannot be repeated for three turns`, `a shielded boss ignores stun and silence`, `turns advance when a whole side is stunned`, `an illegal target is refused and costs nothing`.
- [ ] Extend the existing `preview equals the real damage` test to random commands over all kinds.
- [ ] Implement, run the file, expect PASS. Commit `feat(chrono-remake): full move sets and timed effects`.

### Task 2: The two sides of Đại Việt

**Interfaces, produced:** `ERAS.viet.sides = { dan: { name, named: [3 units], soldier }, thuy: { ... } }`, each unit `{ id, name, el, hp, spd, bio, attack, skills: [3], ultimate? }`. Names and moves come from the old game's data.

- [ ] Write failing tests: `each side has three named fighters and one soldier`, `every fighter has an attack and three skills`, `only named fighters and the boss have ultimates`, `each side has at least one element the boss is weak to`, `every unit has a story`.
- [ ] Implement the data. Expect PASS. Commit `feat(chrono-remake): the water clan and move lists for Dai Viet`.

### Task 3: A computer opponent for either side

**Interfaces, produced:** `chooseCommand(state, id) -> command` for any unit on either side. `unit.intent` is chosen one turn ahead and shown to the player. `state.player: 'a'|'b'` replaces the fixed team.

- [ ] Write failing tests: `the shown intent is what happens unless it is cancelled`, `if the target falls, the intent is re-aimed and shown again`, `the computer always returns a legal command` over 2000 random states, `the computer cracks the shields of a player-controlled boss`, `it heals an ally below 35% health when it can`.
- [ ] Implement. Expect PASS. Commit `feat(chrono-remake): opponents that use their whole move set`.

### Task 4: Battle types

**Interfaces, produced:**
- `FORMATS`: `duel, even, horde, boss, war, civil, brawl, counter, survivor, rookie, titan`, each `{ name, text, a, b, ...rules }`.
- `encounter({ rng, eras, format, side }) -> { era, format, a, b, player, lineup }`. `titan` is drawn only when two eras exist.

- [ ] Write failing tests for each type over 500 seeds: team sizes from the spec, `civil draws both teams from one side`, `counter uses two elements, one beating the other`, `rookie has no ultimates`, `survivor starts at 55 to 85% health`, `the player is on each side about half the time`.
- [ ] Write the failing balance test: the simple player wins between 45% and 85% of 200 battles of each type, on each side, and every battle ends within 60 player turns.
- [ ] Implement, then tune health and damage only. Record the numbers in the spec. Expect PASS. Commit `feat(chrono-remake): eleven battle types`.

### Task 5: Crowds on the stage

**Interfaces, produced:** `placesFor(lineup, countA, countB, hasBoss) -> { a: [x, z][], b: [x, z][], camera }`, replacing the fixed `PLACES`. New models: Thuỷ Tinh, Long Nữ, Giải Thần, Binh Tôm Càng.

- [ ] Write the failing test `every unit is visible and tappable` for every battle type and line-up at 1280×400, 844×280 and 390×350: inside the view, with at least 24 px of its own width uncovered, or 16 px when a side has more than four.
- [ ] Implement placement. Soldiers of one type share geometry and textures.
- [ ] Every fighter attacks the way their weapon works: bows and spells from a distance, blades and spears up close.
- [ ] Build the four models in the approved style, and show them to the user as a screenshot before continuing.
- [ ] Add finishers for Thuỷ and Băng, and short visuals for heal, barrier, poison, mark, stun and silence.
- [ ] Check in the browser: memory flat over eight jumps between types, soldier hits within 0.5 s. Commit `feat(chrono-remake): crowds and the water clan on stage`.

### Task 6: Six commands and choosing a target

**Interfaces, produced:** `chooseTarget(ids) -> Promise<id | null>`, with tap, arrow keys, Enter and Esc.

- [ ] Console with six move cards in the old layout (built for four in stage 1), each with its cost, exact number and short effect. Keys 1 to 6.
- [ ] Target rings and small health bars over enemies when there is more than one. Intent tags shrink to an icon and number in crowds, and tapping one opens the profile.
- [ ] Profiles list the full move set, timed effects and the current intent. The log covers every kind of move.
- [ ] Check in the browser: no overflow at 1280×800, 844×390 and 390×844, one command per double tap, Esc cancels targeting. Commit `feat(chrono-remake): six commands and target choice`.

### Task 7: Finish and hand over

- [ ] Start screen draws a random battle type and announces it with its one-line rule. `?debug` can pick type, side and line-up.
- [ ] Rules window explains the six commands, effects and battle types.
- [ ] Run `node --test 'tests/*.test.mjs'`, then play each type once in the browser, on desktop and phone sizes.
- [ ] Independent review of the stage, one fix pass, then the user's playtest.
