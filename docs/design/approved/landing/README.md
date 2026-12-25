# Landing page

The first page a signed-out visitor sees: what Flol is, how it works, and one key into [Pick your squad](../front-door/). A signed-in manager never sees it.

**Approved:** Craig, 25 Dec 2026, "Yes, save it", in the reskin's look ([plate.md](../../plate.md)), in both leagues, at 1440 and at 390. The players, points, league and dates are the reskin's made-up season (`../shared.js`), not roster data. This binds layout, content and order; plate.md how it is drawn.

**Contents:** [Files](#files) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Controls](#controls) · [Not drawn](#not-drawn) · [Placeholders](#placeholders)

## Files

| File | Shows |
|---|---|
| `1440.png`, `page.html` | The LCK |
| `1440-lec.png`, `page.html?r=lec` | The LEC |
| `390.png`, `390-lec.png` | The same on a phone |

## Borrowed

- **FPL's signed-out page**: a pitch and one key, then what you do in pictures: pick a squad, join leagues, beat friends.
- **Sorare and Sleeper**: a short headline, one line, one key, and the game itself beside them.
- **Points** ([../points/](../points/README.md)): the Rift and its tiles. The Rift's drawing is untouched.

## What binds

1. **Top bar**, a visitor's: Stats, `LCK` (`LEC`), Rules; the region switcher; `Log in ›`.
2. **The pitch**, left: `Run your own LCK team`, one sentence that says it is free, fantasy and which league, then the page's one filled key, `Pick your squad ›`. Under it, `No sign-up to start. Join any week.`
3. **The league's ten crests** under a rule, 58 wide, each over its code. No square behind them.
4. **The Rift**, right, 600 wide, with a finished week's seven starters: Points' tile with `pts` beside the figure and no opponents. None is tapped, and nothing on it can be.
5. **Four steps**, each a band with its number and a picture made of the game's own parts:
   - `Pick a squad of nine` (Craig's words): nine shirts, each with its slot, and the budget.
   - `Score points`: the Captain's week, game by game, `Best 2 per series`, the dropped game struck out.
   - `Name a Captain`: his points × 1.5 (rounded down, spec/04).
   - `Beat friends`: a private league's top five, your team on the plate, `Join with a code`.
6. **The figures agree**: the Captain's total on the Rift, in step 2 and in step 3 is one sum. Three first-time readers stopped at figures that didn't.
7. **The foot strip**: `Next deadline`, its day and time and the countdown on the region's backdrop, then the key again.
8. **The phone, in order**: the pitch, the Rift, the crests in two rows of five, the four steps, the foot strip. On the Rift only Flex and Coach are named.

## Controls

- **Pick your squad ›**, twice: the front door. Sign-up still waits for Save ([spec/09](../../../../spec/09-onboarding.md)).
- **Log in ›**: the log-in sheet. **LCK / LEC**: the same page for the other league.
- **Stats, LCK, Rules, Help, Privacy, Terms**: their pages.

## Not drawn

- Between the splits, when nobody can pick a team: `page.html?s=over` is a proposal, not approved.
- What a friend's league link opens for a visitor.

## Placeholders

The Rift's week, the Captain's games and the league are an example, the same for every visitor. Only the crests and the deadline are live.
