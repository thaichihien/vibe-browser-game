# Chrono Drifter remake: seven jumps through time (design)

Date: 2026-12-25
Status: approved 2026-12-25, with slightly larger fighters. Amended the same day after a comparison with the old game (battle types, move sets, returning features): amendment awaiting approval
Source game: `games/chrono-drifter/` (Kẻ Trôi Thời Gian), original design in `2026-09-02-chrono-drifter-design.md`
Target: `games/chrono-drifter-remake/` (folder game)
Playable mock-up: https://claude.ai/artifact/M5kGcwF2q85HjXoVhX14oB (throwaway: it settles look and feel, its code is not carried over as is)

## Intent

The current game gets boring. Battles do not connect to each other, all 30 eras play the same way, enemy plans are hidden, and the fighters are still emoji on a dense panel of numbers. The remake keeps the one idea that works, being thrown at random into somebody else's turn-based battle, and rebuilds everything around it.

Success means:

1. Two battles in a row feel different to play, not only to look at.
2. A player can say why they lost, because the enemy's plan was on screen.
3. Finishing a run makes you want to start another, because the eras, line-ups and rewards will differ.
4. It reads as detailed pixel art at first sight.

## Goals and non-goals

Goals: 7-jump runs, 12 eras with a unique rule each, readable enemy turns, 3D pixel-art presentation, strong hit effects, generated music, and comfortable play on a phone.

Non-goals: multiplayer, grid movement, the other 18 eras (later updates), painted or purchased art, an English version.

Anti-goals: letting the player choose the era or side; eras that are only a reskin; a command panel full of competing colours; effects so long that a normal turn drags.

## Decided with the user

| Topic | Decision |
|---|---|
| Core | Random era and random side stay |
| Structure | Fewer, deeper eras (approach A), widened to 12 |
| Art | 3D models built in code, as in the mock-up |
| References | Bellward Preserve for mood and texture, Heirs of the Rain Gate for frames and the turn-order row. Staging does not have to follow Bellward |
| Staging | Varied line-ups like the current game, not one fixed layout |
| Scale | Fighters modest in size (1.12), bosses towering |
| Type | No pixel font: Philosopher for titles, Alegreya Sans for the rest. The moves and battle log use the small monospace type and colours of the old game |
| Commands | Dark cards with a single gold accent, not coloured blocks. Laid out like the old game: moves on the left, battle log always open on the right |
| Move names | Every move shows its own name, like the old game, not a generic command name |
| Attacks | Fighters attack the way their weapon works. An archer shoots from where they stand |
| Hits | Critical and elemental hits each get a unique, heavy finisher |
| Icons | New game emblem and a drawn icon set instead of emoji |
| Sound | Music and sound effects are wanted |
| Battle types | All 11 from the old game stay |
| Moves | Every fighter has a full move set, like the old game |
| Returning features | Character profiles, battle log, hub link, mute key and time vortex (built). Reveal before a battle, abandoning a run, career stats and some era events (planned) |

## Approaches considered

- **A. Fewer, deeper eras (chosen).** Each era gets its own rule, arena, boss and fighters. The cost is that 18 eras wait.
- **B. All 30 eras from shared parts.** More variety on paper, but eras would look and play alike, which is today's problem.
- **C. Grid tactics.** Position would matter most, but battles get slower and move furthest from the current feel. Line-ups bring back a little of this without a grid.

For the art, painted sprites inside a 3D scene would come closest to the references, but need about 48 characters, 12 bosses and 12 backgrounds in one matching style. Code-built models were chosen.

## A run

| Jump | What happens |
|---|---|
| 1 | Opening battle. You receive a team of four from the side you land on |
| 2 | Normal battle, any battle type |
| 3 | Hard battle: era boss, better reward |
| 4 | Rest: heal the team, or shop for modern items |
| 5 | Normal battle, any battle type, plus one era event |
| 6 | Hard battle: era boss, with a second era's rule stacked on top |
| 7 | Time boss, mixing the rules of eras visited this run |

- Before each battle a short reveal rolls the era, the two sides, the battle type and your side, as in the old game.
- Difficulty is no longer rolled. It rises with the jump number.
- A run can be abandoned from the menu with a two-press button. It keeps half of the ⧗ earned.
- The start screen shows runs won, best run, battles won and eras visited.
- Era, side, battle type and line-up are drawn at random. An era never repeats within a run.
- Each era has two sides. The coin flip decides whose line you stand in, who you fight and who can be recruited afterwards.
- After every win, choose one of three: a fighter (replacing one of your four), a skill (replacing one fighter's skill) or a relic.
- Wounds carry over. A fallen fighter returns with 30% health after a win. The run ends when all four fall.
- Losing keeps the ⧗ earned. ⧗ unlocks new starting choices and items between runs, never raw stat upgrades, so skill stays in charge.
- The run is saved after every jump and between turns, so closing the tab loses nothing.

## Battle

The battle type decides who fights. Your own four are used wherever the type allows it. Otherwise you borrow bodies for that battle only, and your four return afterwards.

| Type | Who fights | Your four |
|---|---|---|
| Tay đôi | One against one | You pick one of them |
| Chạm trán | 4 against 3 or 4 | Used |
| Tử thủ | 3 or 4 named against 6 to 8 soldiers | Used if you land on the small side, otherwise you lead the crowd |
| Săn quái | 4 against a boss with up to 2 helpers | Used, or you are the boss |
| Đại chiến | 6 to 8 on each side | Used, plus borrowed soldiers |
| Nội chiến | 3 against 3 from one side | Three of them, against copies of their own side |
| Loạn đả | 6 to 8 soldiers on each side | Rest |
| Tương khắc | 2 or 3 of one element against 4 or 5 of the element it beats | Rest |
| Kẻ sống sót | 4 against 3 or 4, everyone starts wounded | Used. The extra wounds vanish after a win |
| Tân binh | 4 against 4, no ultimates | Used, with ultimates locked |
| Song quái | Two bosses from two eras, each with 1 or 2 helpers | Rest. You are one of the bosses |

- When you are the boss, your shields and weaknesses work against you, and the enemy tries to break them.
- Hard jumps (3 and 6) are always Săn quái with you as the hunters. Jump 7 is always the time boss.

**Turn order.** Speed sets the order, shown as a row of round portraits. Choosing a command previews how the row will change before you confirm.

**Six commands.** One basic hit, three skills of the fighter's own, guard and ultimate.

| Command | Effect |
|---|---|
| Basic attack | Basic hit under its own name, +1 team energy |
| Skill 1, 2 and 3 | From the fighter's old move list. Cost 1 to 3 energy (maximum 5). Any damaging skill whose element is a weakness removes one shield |
| Đỡ | Halves the next hit on the team, heals the user a little, and moves the user up one place |
| Tuyệt kỹ | Needs a full rage bar |

- Named fighters and bosses have an ultimate. Ordinary soldiers have five commands, without one.
- The 24 skill kinds of the old game stay: single, area, two-target, piercing, crit, life drain, execute, ramping, fixed, poison, mark, stun, silence, heal, group heal, regeneration, cleanse, buff, team buff, barrier, taunt, charge, weaken, group weaken and rage steal.
- Effects always land. The old hidden chances are gone, so previews stay exact. To compensate, a unit cannot be stunned or silenced again for three of its turns, and a boss with shields up ignores both.
- A skill that needs a target asks for one: tap an enemy or use the arrow keys. With one possible target it is chosen for you.
- Winning a skill as a reward replaces one of the three.

**Intent.** Every enemy shows its next move, its target and a countdown. Nothing important is hidden.

**Shield break.** Bosses have three to five shields, ordinary enemies one or two. Breaking the last one cancels the planned move, stuns the enemy for two turns and doubles damage taken. The shield then returns.

**Critical hits.** Hits on a stunned enemy are always critical. Otherwise criticals come only from era rules, skills and relics, never from a hidden dice roll, so the damage preview is always exact.

**Elements.** The current nine and their cycle stay. A boss is weak to the element that beats its own, plus one chosen by hand.

## Line-ups

The current game's four stagings return in 3D. Each one now changes tactics as well as placement.

| Line-up | Placement | Effect |
|---|---|---|
| Đối mặt | Two sides on their own ground, facing across | None |
| Hàng ngũ | Two ranks, two in front and two behind | The back two take 40% less damage |
| Vây bọc | Your team circles the enemy | Team deals 25% more and takes 25% more |
| Chiếm cao điểm | The enemy holds a rock ledge above you | Team deals 20% less until the shield breaks |

- The line-up is random, never the same twice in a row. Each has its own camera height.
- The reverse cases also exist for ordinary battles: enemies can surround you, and your team can hold the ledge.
- Fighters are 1.12 model scale. Bosses keep the mock-up's size and still tower over the team.
- Every living unit must stay visible and tappable. A test checks projected positions at desktop and phone sizes.

## The 12 eras

| Era | Rule | Boss | Weak to |
|---|---|---|---|
| Đại Việt | **Nước dâng**: each boss action raises the water. At three, a wave hits everyone. A break lowers it | Kim Quy Hồ Lớn | Sét, Mộc |
| Nhật Bản | **Ẩn thân**: each fighter's first hit from hiding is critical | Yamata-no-Orochi | Băng, Thép |
| Ai Cập | **Cân linh hồn**: the same command three times running is punished, variety is blessed | Apep | Quang, Hoả |
| Tam Quốc | **Mượn gió**: wind turns every round. Hits with the wind spread to a neighbour | Voi Chiến Nam Man | Mộc, Hoả |
| Bắc Âu | **Chết đứng**: a fallen fighter gets one last turn | Jormungandr Non | Sét, Quang |
| Miền Tây | **Sáu viên đạn**: the team shares six bullets, and reloading costs a turn | Đầu Máy Ma Số 9 | Mộc, Thuỷ |
| Vũ trụ sâu | **Cửa khoang hở**: each break pushes the enemy toward the airlock. Two breaks eject it | Thuỷ Quái Khe Nứt | Kim, Hoả |
| Cyberpunk | **Quá tải**: skills may exceed your energy but build heat. Overheating skips a turn | ARES Nguyên Bản | Mộc, Sét |
| Thời đại Buồm | **Tàu nghiêng**: the deck tilts, and whoever is on the low side takes more damage | Titan Rạn San Hô | Sét, Hoả |
| Tiền sử | **Giữ lửa**: the campfire fades. When it dies the team weakens until someone relights it | Bạo Long Chúa Tể | Mộc, Băng |
| Địa Phủ | **Nợ máu**: healing is borrowed and repaid after three turns, unless you defeat an enemy | Vạc Dầu Ngàn Năm | Thuỷ, Quang |
| Gánh xiếc đêm | **Vòng quay**: a wheel spins each round and swaps places, doubles effects or trades shields | Vòng Đu Quay Không Dừng | Băng, Ám |

- Each era has two sides, each with three named fighters and one ordinary soldier type, plus one boss, one arena and one song. That is 9 models per era. Three named fighters are needed for Nội chiến.
- Six of the old random events return, one of which strikes at jump 5: Thiên thạch, Nhật thực, Hồi quang, Mạch thời gian đứt, Sương mù dày and Kẻ lạc thời. The names come from the existing era data.
- Two eras must never share a silhouette for their boss or a main arena colour.
- The time boss is a cracked clockwork giant. It borrows the rules of three eras from the current run, one per phase.

## Items and shop

- The shop opens at jump 4. A run holds five consumables. Relics last for the run.
- The first version ships 12 consumables and 8 relics, picked from the current 26.
- The four items that do nothing today are rebuilt: Điện thoại reveals the enemy's next three moves, GPS marks the best target for each command, Máy ảnh keeps one defeated enemy's skill, Đồng hồ cát undoes one turn per battle.

## Look

- Three.js 0.160.0 from jsDelivr, pinned, loaded through an import map. A fallback card appears if the CDN or WebGL is missing, or the page is opened over `file://`.
- Models are smooth shapes with painted-in-code textures, rendered at low resolution. Outlines use a darker shade of the object's own colour. Characters get a stronger outline than scenery.
- Muted natural colours, layered misty backgrounds, one particle type per era.
- Cream and gold frames with crimson accents for information. The command bar is dark, with gold only for energy, rage and a ready ultimate.
- On phones the commands form a 2×2 grid and long descriptions collapse. On a 1280×800 screen all commands are visible without scrolling. Keys 1 to 6 trigger the commands. With six commands the phone grid is 2×3.

## Hit effects

| Hit | What you see |
|---|---|
| Normal | One slash, sparks, a white blink on the target |
| Chí mạng | A split-second freeze, a red and cream comic frame with black silhouettes, two giant crossing slashes, cracked ground, a large number |
| Khắc hệ | A finisher unique to the element, then a large labelled number |
| Vỡ khiên | The shield shatters outward and the camera pushes in |
| Tuyệt kỹ | The scene darkens, a light beam charges the fighter, then a chain of slashes |

Elemental finishers: Băng freezes then shatters the target. Sét darkens the sky and drops one huge bolt. Hoả gathers into a ball and erupts from below. Thuỷ crashes down as a wave. Mộc binds the target in roots and splits the ground. Kim slams it between giant gears. Quang burns it with a column of light. Ám swallows it in a closing sphere. Thép rains blades.

- A normal hit takes at most 0.8 seconds and a finisher at most 1.4. A 2× speed setting exists.
- At most one full-screen flash per hit, and never three within a second. With reduced motion on, freezes, flashes and shaking are off.
- Lost boss health drains with a short delay so the size of the hit is visible.

## Sound

- Everything is generated with Web Audio, with no files to download.
- Each era has its own scale, lead instrument and rhythm. Layers are added as tension rises: calm, fighting, boss.
- Each element, critical hits, shield breaks and jumps have their own sound.
- Music and effects have separate volume sliders, plus one mute button. The mute setting uses the key `chronoDrifterRemake.muted`.

## Structure

```
games/chrono-drifter-remake/
  index.html  style.css
  js/main.js            screens and the turn loop
  js/state.js           save, run save, import of old shards
  js/rules/             DOM-free: battle, elements, eras, lineups, run, rewards, items, ai, rng
  js/data/              eras/<key>.js (names, numbers, song), skills, items, relics
  js/view/              stage, renderer, humans, bosses, arenas/<key>.js, effects, portraits
  js/ui/                commands, turn row, plates, rewards, shop, map of the run
  js/sound/             synth, songs, effects
  js/icons.js           emblem and icon set
```

- `rules/` never touches the page. `resolve(state, command)` returns ordered events and the view plays them, the same contract as today.
- An era rule is an object with hooks (`onBattleStart`, `onRoundStart`, `onAction`, `onBreak`, `onHeal`, `onFall`), so rules can be stacked at jump 6 and mixed by the time boss.
- The same function computes the damage preview and the real damage.
- Static scenery is merged by material. An arena's graphics memory is released before the next one is built. Effect shaders are warmed up when an arena loads. The mock-up needed all three.
- No code is shared with other games. No script is named after ad or tracking vocabulary.
- `?debug` can choose the era, side, line-up and jump number, and can step frames by hand.

## Saves and replacing the old game

- The remake uses its own key, `chronoDrifterRemake.save`. On first launch it copies ⧗ from `chronoDrifter.save` once. The old save is never modified.
- The old game stays on the hub until stage 6, when the hub entry points to the remake. The old folder is only deleted if the user asks.

## Tests

`tests/chrono-drifter-remake.test.mjs`, using Node built-ins only, covers:

- each era rule, alone and stacked with every other rule
- shield, stun, intent cancelling and turn order
- preview equals actual damage
- line-up effects and unit visibility
- run order with no repeated era, rewards, and save and resume
- old shards imported exactly once
- `rules/` imports without a page
- simulated runs with a simple player, to tune difficulty

The user playtests at the end of each stage.

## Stages

1. **One finished battle.** Đại Việt, four fighters, its boss, all four line-ups, final look, effects and music. Done, awaiting the user's playtest.
2. **Every kind of battle.** Full move sets, both sides of Đại Việt, groups of enemies and ten of the battle types. Song quái follows in stage 3, because it needs a second era.
3. **The run.** Reveal, seven jumps, rewards, rest stop, events, stats, saving. Adds Nhật Bản, Ai Cập, Tam Quốc and Song quái.
4. **Eight eras.** Adds Bắc Âu, Miền Tây, Vũ trụ sâu and Cyberpunk, plus the shop.
5. **Twelve eras.** Adds Thời đại Buồm, Tiền sử, Địa Phủ and Gánh xiếc đêm, plus the time boss.
6. **Release.** Balance, phone pass, shard import, hub entry, README and CLAUDE.md.

## My calls, for the user to check

These were not discussed in detail:

- Criticals are never a hidden dice roll. They come from stuns, rules, skills and relics.
- ⧗ unlocks choices, not stat upgrades.
- The line-up effects and their numbers.
- Fallen fighters return at 30% health after a win.
- The shop shrinks to 12 consumables and 8 relics.
- Generated music rather than recorded tracks.
- The remake is a new folder with its own save. The old game is left untouched until release.
- All health and damage numbers are starting points, tuned by simulation in stage 6.
- Đại Việt after the first tuning (2026-12-25): boss health 380, Sóng Hồ Dội Lại 12 damage plus 14 when the wave comes. Sensible play wins every line-up in 13 to 18 team turns, and only ever attacking always loses.
