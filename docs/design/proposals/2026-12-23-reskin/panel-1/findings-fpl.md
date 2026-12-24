# FPL player: Home (J, K, M)

Opened: `lck-1440/J.png`, `lck-1440/K.png`, `lck-1440/M.png`, `lck-390/K.png`, `lck-390/M.png`, and crops of the two phone pictures to read them at full size. Places are x, y in each picture's own pixels (1440 wide, or 390 wide).

**Verdict:** fix these first (all three).

## Ranking

**1. M, 2. K, 3. J.**

The five jobs, walked on each desktop picture:

| Job | J | K | M |
|---|---|---|---|
| See the deadline | Right column, small (1065–1195, 165) | First thing seen, yellow card (172–555, 490–605) | First thing seen, top right (805–1365, 100–240) |
| Who may not play | In the deadline panel (1065–1390, 336) | In the deadline card, with the shirt (172–676, 645–720) | One small line under the keys (935–1232, 397) |
| Get to Pick Team, Transfers | Both keys under the countdown (1065–1390, 245) | Keys at the foot of the page (144–1296, 2276–2336) | Both keys under the countdown (772–1200, 335) |
| Last week against the Average | Right column, first screen (1065–1390, 603–687) | Top right, first screen, Average and Highest either side of the total (795–1240, 490–625) | A screen and a half down (48–590, 1235–1442) |
| Leagues | Right column, y 840–1045 | y 1285–1558 | y 1190–1450 |

- **M is first** because the three jobs that matter the night before a deadline (the time left, who may not play, the two keys) sit in one cluster at the top right, on desktop and in the first screen of the phone. Free transfers sits in the same bar as Transfers, which is where FPL taught me to look. Its faults are order and decoration, both cheap to fix.
- **K is second.** It shows last week against the Average faster than either of the others. But the brief's one filled key is not at the deadline: it is at the foot of the page.
- **J is third, and why:** it is the only one a manager cannot fully use. There is no region switcher and no Schedule (the top bar has "LCK" as a plain tab at 520–545, 27), so a manager with an LEC team has no way to it. It carries six things the brief bans or does not ask for (two sponsor slots, hangul twice, a "Badge" box, a dot-matrix jeer board) and lacks the one line saying what Flol is. Seven panels wear the same blue bar, so the deadline reads no louder than All managers. No phone picture was given, so I can't judge J on a phone, where the brief says most players are.

Said plainly, so it isn't lost: **J's right-hand column is the fastest path through the five jobs of the three** (deadline, keys, free transfers, warning, last week, leagues, top to bottom, about 1,000px, almost no scroll). On job speed alone, on desktop, J and K are close. J goes last on what it lacks and what it carries. M and K should copy that order.

## J (1440): three weakest

1. **Missing: the region switcher, Schedule, and the line saying what Flol is.** Top bar, 520–545, 27: "LCK" sits as a tab where Schedule belongs, and LEC appears nowhere. Nothing under the head at y≈120. Change: add all three (brief items 1 and 3).
2. **Things the brief bans or doesn't ask for, in prime places.** "presented by Sponsor" in the top bar (1078–1276, 27); a Sponsor box and "All sponsors are made up" at the foot of the right column (1048–1408, 1070–1215); hangul after the team name (230–310, 100) and after the tier (480–535, 92); a "Badge" box (546–602, 100); the "SELL YOUR BOT LANER" board (382–666, 745). Change: take all six out.
3. **The deadline doesn't lead.** Seven panels have the same blue header bar; the countdown (1065–1195, 165) is the smallest of the three pictures and sits in the side column, so the eye lands on the lineup's crests first (50–998, 200–448). Change: give the deadline panel its own weight, or put it first.

**Competes that should not:** the gold dot-matrix jeer board (382–666, 745) is the loudest thing in the lower half and is another manager's taunt. Siwoo's "Not starting" tag on the lineup (743–815, 341) is a thin outlined label, quieter than the board.

## K (1440): three weakest

1. **Pick Team and Transfers are at the foot of the page** (144–1296, 2276–2336), about 1,900px below the deadline they belong to. In the deadline card the only way on is a small text link, "Pick Team ›" (543–655, 681), and "Free transfers 1" (172–676, 763) has no Transfers beside it. Change: put both keys in the deadline card, under the countdown (jobs: get to Pick Team and Transfers). Check this: if the bar is fixed to the bottom of the window it is always in reach, but on a desktop it is still the furthest thing from the eye, and FPL never puts its main keys there.
2. **The head takes 280px and holds something I can't read** (0–1440, 72–352). The team's name is already in the top bar (1141–1296, 35). The giant T1 truck (1100–1410, 105–320) is not in the brief and nothing says what it is: my favourite team? A sponsor? Change: shrink the head to a line and drop or label the truck. It pushes Leagues to y 1285.
3. **Leagues is a screen and a half down** (736–1296, 1285–1558), under the ten-series block (736–1296, 860–1242). The series are already written on every starter's row ("v DK NS"), so the block repeats them above a weekly job. Change: Leagues above the series.

**Competes that should not:**
- The truck (1100–1410, 105–320): the biggest picture on the page, for no job.
- The next three deadlines (172–676, 817–968) take a third of the yellow card, in the same bold as the warning. They are for planning, not tonight.
- Two numbers of the same size side by side: 9h 45m (172–555, 490–605) and 109 (905–1135, 490–605). Both are facts I want, so this is taste: Craig's call.
- The Captain's C (222–248, 1335–1360) is a small black disc on a red shirt's corner, the quietest mark on its row. The captain is the week's biggest call; J and M both show it louder.

**Praise with a job:** Average 79, total 109, Highest 136 in one line (795–1240, 490–625) answers "how did I do against the Average" in one look, faster than J's or M's stacked rows. Players written team then name (HLE Zeus) on every row: no remembering who plays for whom.

## M (1440): three weakest

1. **Last week's score and Leagues are below the series block.** Week 3 is at 48–940, 1190–1445 and Leagues at 1012–1392, 1190–1450; the series (48–1392, 900–1105) sits above them and repeats the "v" lines already under each starter (75–1110, 828). Two of the five weekly jobs need more than a screen of scroll. Change: Week 3 and Leagues straight under the lineup, the series below.
2. **The Not starting warning is the weakest thing in the deadline cluster.** One small unboxed line (935–1232, 397), floating under the key bar, and a small tag on Siwoo's shirt (850–948, 731). "Who may not play" is the second job of the night. Change: give it the weight K gives it (the shirt, a ground, one tap to Pick Team).
3. **Decoration and the least urgent block get the most ink.** All managers' three shirts (670–1350, 1640–1785) are the biggest shirts on the page, bigger than my own lineup's (58–1122, 635–775), with a purple brush stroke behind them. A peach brush stroke (665–1035, 30–155) runs up behind Live and towards the region switcher. Another sits at the foot (745–1440, 1900–2034). Change: All managers' shirts no bigger than the lineup's; brush stroke behind the countdown only.

**Also:** the bench is faded (1185–1385, 540–760): "1 · MID", "2 · JUNGLE", Bdd and Cuzz are dim on the one night a starter is Not starting and I need to know who comes in. Check this for contrast. Starters are written name only, with the team on the shirt tile (e.g. 68–100, 758 then 93–157, 798), not team then name as the brief rules.

**Competes that should not:** the three brush strokes above; All managers' shirts.

**Praise with a job:** countdown, Pick Team, Transfers and Free transfers in one bar (772–1392, 100–372): the deadline job and both ways on in one look and one click. Faker's column is lit as well as carrying the C (358–512, 546–862): the captain is found at once. The lineup across the page reads like FPL's squad view; no scroll to see all seven.

## K (390): three weakest

1. **Last week's score is two and a half screens down** (16–374, 2000–2356), under the whole lineup and bench; Leagues is at y 2996–3240. Change: the Week 3 card straight after the deadline card.
2. **Half the tabs are off the edge with nothing to say so.** Second row of the top bar (16–390, 77): Home, Pick Team, Transfers, Points, and "Points" ends cleanly at the right edge, so Leagues, Stats, Schedule and Live look as if they don't exist. Change: clip a tab mid-word or wrap to two rows as M does (job: check his leagues).
3. **No Pick Team words at the deadline.** The Siwoo strip (33–355, 563–638) ends in a bare chevron; the keys are only in the bar at the foot (0–390, 3920–3983). Check this: if that bar is fixed to the bottom of the screen it is a good phone pattern and this drops to a small fault; if it scrolls with the page, it is the worst fault here.

**Competes that should not:** the truck (275–385, 130–205) and a two-line name take 190px before the deadline; the next three deadlines (33–355, 735–900) fill the bottom third of the yellow card.

## M (390): three weakest

1. **Last week's score is three and a half screens down** (20–370, 2970–3400) and Leagues at y 3430–3640, of a 4,673px page. The series block above them is 760px tall (20–370, 2140–2900). Change: as desktop, Week 3 and Leagues above the series; fold the series two to a row or by day.
2. **The warning is a single small line** (62–330, 745), under Free transfers, with no ground and a small chevron as the only sign it can be tapped. Change: as desktop.
3. **The bench is faded** (20–370, 1990–2090): Bdd and Cuzz and their order numbers are dim. Check this for contrast. Change: full strength; the order is a fact, not a footnote.

**Competes that should not:** the brush stroke at the foot (40–390, 4610–4673); Star and Flop's shirt tiles (≈20–200, 3170–3260) are larger than the lineup's.

**Praise with a job:** all eight tabs show in two rows (0–390, 60–140), so Leagues is one tap from the top. Pick Team and Transfers sit directly under the countdown (20–370, 595–655), in the first screen, with no doubt about whether a bar is fixed.

## Craig's calls

- **K's truck in the head.** The brief's head is the name and the tier. Options: drop it; or keep it small with a label saying what it is (favourite team?).
- **Where the two keys live on a phone.** Under the countdown (M), or a bar fixed to the bottom of the screen (K, if it is fixed), or both.
- **Brush strokes in M.** Behind the countdown they help the deadline lead; elsewhere they are decoration. Taste: keep one, or none.
- **Two giant numbers in K** (countdown and 109 at the same size). Taste.

## What I couldn't judge

- J on a phone: no picture given.
- Whether K's Pick Team / Transfers bar is fixed to the window: the pictures are full-page shots.
- Contrast figures for M's faded bench: by eye only.
- The agent file asks for SPEC.md's glossary; the caller said to read nothing else, so I used the brief's words.
