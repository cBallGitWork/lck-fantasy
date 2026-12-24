# Project facts for Forge's shared skills

Flol's facts for the kit's skills (`/grill` and the rest, `.claude/skills/`), started from
`.claude/skills/project-facts.example.md`. The skills keep the method; this file keeps what differs here.

## Grill
- Spec: `SPEC.md` (index), one file per feature in `spec/NN-name.md`. Only Craig's answers go in.
- Glossary: `SPEC.md`, Glossary. Where FPL and the LCK each have a word for one thing (gameweek and
  week, club and team), it says which one the game uses.
- Decisions log: `docs/decisions.md`. Wants list: `docs/to-grill.md`. Research, background only and
  resting on search snippets: `docs/research/`.
- Model to follow: FPL's structure. Say how FPL does it, then what the LCK changes (five roles, series
  of games, splits, a coach), and recommend FPL's way unless the LCK breaks it. Other esports fantasy
  games are background, never the product. Examples come from a real LCK week.
- Issue label: `lane:auto` for one the lead builds, `lane:craig` for one that waits for Craig
  (`docs/PIPELINE.md`). At most five questions per ask (`guard_ask.py`).

## Deepen
- Architecture map: `ARCHITECTURE.md`.
- Kept as data, never a constant: the LCK's facts (teams, rosters, splits, dates, series length) and
  every value Craig may tune (prices, points, buffs, deadlines), per competition.

## Refactor
- Never a refactor here: scoring, prices, deadlines and transfers (what a manager's points, bank or
  squad become); lifting an LCK fact or a tunable value into a constant; building ahead.
- Rules it reads: `docs/PHILOSOPHY.md`; words from `SPEC.md`'s glossary. `pr-reviewer` runs after.

## Retro
- Checks live in: `.claude/hooks/` with tests in `.claude/hooks/tests/`; app tests beside their code
  (`*.test.ts`); scripts `npm run verify` runs.
- Docs that count: `CLAUDE.md`, `SPEC.md`, `spec/`, memory. A standing answer of Craig's becomes a
  `Kind` in `.claude/hooks/guard_ask.py`.

## Verify
**On Craig's Mac, run only the tests for what you changed, and leave the full gate to CI** (Craig,
24 Dec 2026: "im trying to take load off mac"; "Yes, do both"). CI runs `npm run verify` on every pull
request and nothing merges until it passes. So before a commit there:
1. The test files you changed and those covering the code you changed: `npm test -- <files> --maxWorkers=1`,
   one heavy command at a time. Lint and typecheck already run when a turn ends (`quickCheck`).
2. A hook you changed: its own checks, below. Report the rest as "left to CI".

The full gate, which CI and the builds on GitHub run:
- `npm run verify` — the contents lists, the regression pack, the kit check, the design lint, every
   hook's checks, lint, typecheck and the tests, in that order (`package.json`).
- One hook's checks alone: `.claude/hooks/tests/<suite>.sh`.

## Handover
- Where: the session's memory folder as `handover-<YYYY-MM-DD>-<topic>.md`, one line for it at the
  top of the handovers in `MEMORY.md`. Issues and pull requests by their full GitHub URL.
