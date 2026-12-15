# 01 · Hex Grid (Pocket Triage Grid): design notes

Living brainstorm doc.

## Pitch
Triage on a 7-hex cluster. A conveyor of zone cards rolls toward you: Seed, then Escalate, then Detonate. Each turn you play one fast chip *before* the conveyor and one slow chip *after* it.

## Core loop
- Plan: pick a fast chip (with target) and reserve a different slow chip.
- Fast chip resolves, then the conveyor: zones that match Detonate cause scars (and cascades on re-scar), zones matching Escalate grow threats, and the Seed card spawns new ones.
- The slow chip is aimed *after* you see the updated board.
- Chips go on a 1-turn cooldown. Win by surviving to turn 10 with scars left, or by clearing the grid from turn 5.

## What's interesting
- **Fast/slow split with deferred aim.** You commit to *which* slow chip before seeing the result, but choose *where* after. A neat form of hedging.
- **The conveyor is a visible three-turn forecast.** Planning around zones that are about to detonate is the skill.
- Cooldowns rotate your toolkit, so you can't spam the best chip.
- Deep: random play and a shallow look-ahead never won, while a stronger search won every seed tested. There is real planning here.

## What isn't working yet
- Hard to read: chip effects, zone letters, tiers and cascades are a lot to hold in your head on a phone.
- The branching is large (~75 options a turn), mostly from targeting. It may feel like busywork rather than choice.

## Ideas
- Cut to 4 chips, or merge some fast/slow pairs, to lower the reading load.
- Highlight on the board which cells the conveyor will hit this turn (detonate / escalate / seed overlays).
- A "plus" deck variant that shifts per run, once seeding is fixed.

## Series-wide note
The UI always starts from seed 1 (`initRun()` / `initRun(1)` in `src/ui.js`), so every run is the same, even where the rules call for a shuffle. Fix this before judging replay value.
