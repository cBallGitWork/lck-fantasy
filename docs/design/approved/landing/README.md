# Landing page

The first page a signed-out visitor sees: what Flol is, how it works, and one key into [Pick your squad](../front-door/). A signed-in manager never sees it.

**Approved:** Craig, 25 Dec 2026, "Yes, save them both", in the reskin's look ([plate.md](../../plate.md)), in both leagues, at 1440 and at 390. The players, points, league and dates are the reskin's made-up season (`../shared.js`), not roster data. This binds layout, content and order; plate.md how it is drawn.

**Contents:** [Files](#files) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Between the splits](#between-the-splits) · [Controls](#controls) · [Not drawn](#not-drawn) · [Placeholders](#placeholders)

## Files

| File | Shows |
|---|---|
| `1440.png`, `page.html` | The LCK |
| `1440-lec.png`, `page.html?r=lec` | The LEC |
| `390.png`, `390-lec.png` | The same on a phone |
| `1440-over.png`, `1440-over-lec.png`, `page.html?s=over` | Between the splits |
| `1440-over-no-dates.png`, `page.html?s=over&d=none` | The next split's dates not out yet |
| `390-over.png`, `390-over-lec.png` | Between the splits on a phone |

## Borrowed

- **FPL's signed-out page**: a pitch and one key, then what you do in pictures: pick a squad, join leagues, beat friends.
- **Sorare and Sleeper**: a short headline, one line, one key, and the game itself beside them.
- **Points** ([../points/](../points/README.md)): the Rift and its tiles. The Rift's drawing is untouched. The pictures are of the built page since the tiles' words grew (Craig, 26 Dec 2026); `page.html` still draws the smaller ones.

## What binds

1. **Top bar**, a visitor's: Stats, `LCK` (`LEC`), Rules; the region switcher; `Log in ›`.
2. **The pitch**, left: `Run your own LCK team`, one sentence that says it is free, fantasy and which league, then the page's one filled key, `Pick your squad ›`. Under it, `No sign-up to start. Join any week.`
3. **The league's ten crests** under a rule, 58 wide, each over its code. No square behind them.
4. **The Rift**, right, 600 wide, with a finished week's seven starters: Points' tile with `pts` beside the figure and no opponents. None is tapped, and nothing on it can be.
5. **Four steps**, each a band with its number and a picture made of the game's own parts:
   - `Pick a squad of nine` (Craig's words): nine shirts, each with its slot, and the budget.
   - `Choose your starters` (Craig's idea): the seven with their roles, the Captain marked, then the bench's two.
   - `Score points`: the Captain's week, game by game, `Best 2 per series`, the dropped game greyed (Craig, 31 Dec 2026; was struck out), then his points × 1.5 (rounded down, spec/04).
   - `Beat your friends`: a private league's top five, your team on the plate, `Join with a code`, and one line for Overall with its tier.

   Under them, `Full rules ›` (Craig). Four stand-in players compared two sets of steps: three wanted the starters shown, and all four chose friends over the world.
6. **The figures agree**: the Captain's total is the same on the Rift and in step 3. Three first-time readers stopped at figures that didn't.
7. **The foot strip**: `Next deadline`, its day and time and the countdown on the region's backdrop, then the key again.
8. **The phone, in order**: the pitch, the Rift, the crests in two rows of five, the four steps, the foot strip. On the Rift only Flex and Coach are named.

## Between the splits

From a split's last series until picking opens for the next, nobody can pick a team or make an account ([spec/09](../../../../spec/09-onboarding.md)). The page is as above, but:

1. **No `Pick your squad`**, and no line under it. On the backdrop in its place: `Split 1 is over` (`Spring is over`), `Picking opens` with its date and time, and the countdown.
2. **The crests have no heading and can't be chosen**, as it read as picking your team (Craig).
3. **The foot strip** is the next split's name and its first deadline, with no backdrop.
4. **With no dates yet**, `Split 1 is over` stands alone and the foot strip is left out.

## Controls

- **Pick your squad ›**, twice: the front door. Sign-up still waits for Save ([spec/09](../../../../spec/09-onboarding.md)).
- **Full rules ›**: the Rules page.
- **Log in ›**: the log-in sheet. **LCK / LEC**: the same page for the other league.
- **Stats, LCK, Rules, Help, Privacy, Terms**: their pages.

## Not drawn

- What a friend's league link opens for a visitor.

## Placeholders

The Rift's week, the Captain's games and the league are an example, the same for every visitor. Only the crests and the deadline are live.
