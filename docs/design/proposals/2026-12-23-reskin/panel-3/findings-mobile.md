# Mobile findings: Home (N, Q) and Pick Team (X, Y, Z)

**Contents:** [What I looked at](#what-i-looked-at) · [Mobile: Home](#mobile-home) · [Mobile: Pick Team](#mobile-pick-team) · [Craig's calls](#craigs-calls) · [Limits](#limits)

## What I looked at

- Opened: `N.png` and `Q.png` in `home-lck-390/` and `home-lec-390/`; `X.png`, `Y.png`, `Z.png` in `pick-lck-390/` and `pick-lec-390/`; and all 35 phone-high slices cut from them (844 high, in `slices/`).
- **No picture of V.** I was given no phone picture of V and did not open any 1440 picture. V is not ranked or judged anywhere below. Home is N against Q only.
- Places are given as y on the full 390 picture (LCK unless said). Sizes are read by eye from the pictures, so treat them as close, not exact.
- Not checked against `plate.md`, as told.
- What a picture can't settle is marked "check this" or "check on a phone".

---

## Mobile: Home

**Verdict:** Q works on a phone once three things are fixed. N needs its top re-cut first.

### 1. Ranking (N and Q only)

1. **Q**
2. **N**

Why N is worst: its first phone screen holds no lineup. A two-row menu (y 57–133), the team name as a heading (y 150–190), a tall tier card (y 200–315), the countdown, Free transfers, the warning and a next-deadlines strip (y 605–685) come first, so the first starter only begins at y 730 and is cut by the bottom of the screen. The manager's weekly question the evening before a deadline, "is my seven right?", needs a scroll before it can even be asked. Q answers it on screen one: countdown, warning, and five and a half starters with the day each one plays.

### 2. Part by part (N or Q; V not seen)

| Part | Best | Why |
|---|---|---|
| The head | Q | Name, tier crest, rank and move in one 60-high line (y 100–150); N spends about 180 (y 150–330) and says the team name twice (top bar y 27, heading y 168). |
| The countdown and its keys | N, narrowly | Same countdown in both; N keeps Free transfers right under it (y 478–508), where the transfer decision is made. In both, Pick Team and Transfers appear only as a bar at the page's foot: check this is fixed to the screen. |
| The warning | Q | One 48-high line (y 302–350) says who, what and when; N's takes 58 and adds a shirt the lineup row already shows. |
| The lineup | Q | Each row gives the day beside each opponent ("Wed v DK / Sat v NS", y 375–415); N gives opponents with no day (y 790), and its series list is two screens further down. |
| The bench | Q | Big 1 and 2 at the left (y 1085–1140) make the order readable at a glance; N's "1 · MID" is small type beside a tile (y 1305). N's is shorter, though (60 against 110). |
| Last week | N | Same facts; N has it on the second screen (y 1415), Q on the third (y 2260). |
| The series | Q | Only Q marks which of the manager's players are in each series (the "Yours" icons either side, y 1340–1680). The icons are about 14 px: check on a phone. |
| Leagues | N, narrowly | Same four rows; N's boxed move chips (y 2440–2590) are easier to find at the row's end. Neither row looks tappable. |
| Following | N | Fixture sits under the name, so a long manager name has room; Q puts name, crests, points and link on one line (y 3080–3200) and a long name would run into the crests. |
| All managers | Q | Sits at y 1370, before the deadline facts run out; N leaves it last (y 2960), under Following. |
| The next deadlines | Q for place, N for shape | Q moves them off the first screen (y 1575); N's three-across strip is half the height (80 against 170). |
| Colour | Q | LEC: Q stays white on navy; N's LEC puts small dark type on a blue-to-teal ground, weakest at the left edge (day labels "FRI / SAT / SUN", x 16–40, LEC y 1440–1620). LCK: Q's purple bands show where the lineup and Week 3 start and stop while scrolling; N is one flat ground. |
| Type | N | N's small type is bigger and white (role labels, team codes at about 14 px); Q leans on small grey capitals (team codes y 407, "BENCH" y 981, "YOURS" y 1304, the rank under the tier y 135). |
| The phone's first screen | Q | Countdown, warning and most of the lineup; N shows the head, the countdown and the top of one starter. |

### 3. One Home: Q as the base

**Move into Q from N**

1. **Free transfers under the countdown.** Take N's row (N y 478–508) and put it between Q's countdown band and the warning (Q y 290–300). Remove Q's copy under the bench (Q y 1150), where it reads as a bench fact.
2. **N's type sizes for small labels.** Team codes, role labels, "BENCH", "YOURS" and the rank under the tier go up to N's size and to white, in Q's lineup rows (y 365–956), bench and head.
3. **N's next-deadlines strip, in Q's place for it.** Swap Q's three-row list (y 1575–1730) for N's three-across strip (N y 605–685), and move it below Leagues: it is the least urgent thing on the page and in Q it sits above last week.
4. **N's two-line Following row** (name, fixture beneath; N y 2700–2890) in place of Q's one-line row, so long names survive.
5. **Last week higher.** Put Q's Week 3 block where N has it, straight after the bench and before the series. (Order is partly the UX reviewer's call.)

**Leave out, from N**

- The tall tier card and the repeated team-name heading (y 150–330): 180 px of first screen for facts Q fits in 60.
- The next-deadlines strip on the first screen (y 605–685): pushes the lineup off it.
- The shirt in the warning (y 535–590): adds height, repeats the lineup.
- The two-row menu (y 57–133): costs 38 px more on every page. But see Craig's calls: it is the only version where all eight pages are visible.
- LEC's light gradient ground under small text: weaker to read at the left edge. Taste in part; Craig's call.

**From V:** nothing to say; no phone picture.

### 4. Three weakest things each

**N**
1. No lineup on the first screen (first starter at y 730, cut at 844). Fix: fold name, tier and rank into one line as Q does; move next deadlines down.
2. Opponents with no day in the lineup rows (y 790, and each row to y 1275), with the series list far below at y 1790. Fix: day beside each opponent, as Q.
3. Small taps at the top: two menu rows about 38 high stacked with no gap (y 57–133), the LCK / LEC switcher about 30 high beside the account menu (y 12–42), and "Cheer / Jeer" links about 30 high (y 2730–2880). Fix: 44 high each, with space between.

**Q**
1. The menu hides Stats, Schedule and Live with no sign there is more: "Leagues" ends cleanly at the right edge (x 384, y 72). Fix: cut the next label mid-word, as the Pick Team pictures do ("Leagu", y 77), or add a fade. Check this row scrolls.
2. Small grey type carries real facts: team codes (y 407 and each row), the rank and its move (y 135), and above all the "Yours" icons (y 1340–1680), Q's best idea drawn at about 14 px. Fix: N's sizes; icons at 18–20 px. Check on a phone.
3. Free transfers stranded under the bench (y 1150), and next deadlines (y 1575) above last week and Leagues. Fix: as in part 3.

**Both:** if the Pick Team / Transfers bar is not fixed to the screen, the page's main action is 3,300 px down. If it is fixed, it covers about 75 px: on N that is the only starter on the first screen. Check this.

### 5. Shown by one and not the other; hidden or buried

- **Only Q shows:** the day of each starter's series in the lineup row; which of your players are in each series ("Yours"); a role icon after some names in All managers and Star (Faker y 1437; in LEC Caps, Caliste) that looks like "you own him". That last mark has no label: check this.
- **Only N shows:** nothing that is a fact. Its extra shirts (warning, All managers) repeat what is known.
- **Buried in Q:** last week (y 2260) and Leagues (y 2620), three screens down; three menu pages off the right edge.
- **Buried in N:** the lineup (below screen one) and All managers (y 2960, the last thing before Riot's notice).

### 6. Is either "any app"?

Neither, on the first screen: the brush-stroke countdown, shirt tiles and role icons are its own in both. N comes closer, because its first screen is a menu, a title and a stat card. Below the series both turn into plain rows that could be any sports app. V: not seen.

### As a native app

Bottom tabs for Home, Pick Team, Transfers, Points and Leagues (the rest under More) would remove the menu question; pull to refresh on Home; the warning opens a sheet, not a page.

---

## Mobile: Pick Team

**Verdict:** fix these first, in all three: the player card and its Captain key sit a screen or more below the player tapped.

### 7. Ranking

1. **Z**
2. **X**
3. **Y**

- **Fastest to read:** Z. Seven starters, two bench and the three buffs all sit on the first screen (rows y 192–678), in 52-high rows with the name at about 14 px. X also fits squad and bench on one screen (map y 320–688, bench y 735–838), but the type inside its 85-wide tiles is small: names about 12 px, opponents about 10 (y 422), the team code about 9 on the shirt (y 392). Y has the biggest type and adds Form and price, but its rows are 100 high and only five starters fit on screen one.
- **Who plays where, who is benched:** X, for roles shown by place on the map, with the bench clearly beneath it. Z is nearly as clear (role label per row, a gap and a "BENCH" heading at y 565). Y is as clear as Z but the bench is on screen two (y 1040).
- **Swap:** X and Z. Tapped Mid and the bench Mid he can swap with are on one screen in both (X: y 455–557 and y 735–838; Z: y 287–347 and y 580–632), with the target in the lower half. In Y the bench Mid is at y 1055–1150, off screen at the moment of the tap.
- **Captain change:** equally poor in all three. The "Captain" key is in the card below the Save bar: Z y 1287, X y 1345, Y y 1743. Tap a player, scroll a screen or two, tap, scroll back. Y is worst by distance. (Check this: the page may jump to the card on a tap; a picture can't say.)
- **Holds up on a phone:** Z, then X, then Y.

**Why Y is worst:** it is the only one where the squad does not fit a phone screen, so the tapped player, his swap, the Save key and his card are each on a different screen (y 557, y 1100, y 1290, y 1370–1770).

### 8. Keep one

**Z** on a phone.

- **Lost from X:** the Rift, the screen's own object and the only version where a role is a place. Z cannot take it in; it is a different shape. See Craig's calls. Also lost: the Rift view / Card view switch (X and Y, y 160–190), which Z does not have.
- **Lost from Y:** Form and price on every row (y 343–372 and down), and whole, large shirts. Z can take Form and price in: opponents move under the name, Form and price take the right column, for perhaps 8 px more per row. The large shirts it cannot take without losing the one-screen fit.

### 9. Two weakest things each

**X**
1. Type inside the tiles is too small for a phone: opponents (y 422), team code on the shirt (y 392), and "Not starting" on Siwoo at about 9 px (y 380); the dimming of the six untapped tiles makes it worse. Fix: opponents at 12 px or more, the code on the name line, the flag as a full-width band on the tile, dim less.
2. The buff tray sits above the Rift (y 208–305), pushing the map down so Save team lands just off the first screen (y 868–916). Fix: tray under the bench, as Z.

**Y**
1. Too long: 100-high rows put the bench Mid (y 1055–1150) off screen when the Mid is tapped (y 510–605), and Save team at y 1265. Fix: Z's row height, keeping Form and price.
2. The card and its Captain key are two screens below the tapped row (y 1743). Fix: a sheet rising over the lower half on tap, Captain as its first key.

**Z**
1. A Play key sits right above Save team: buffs at y 697–800 (Play keys y 757–787, about 32 high) and Save team at y 810–858, itself half cut by the first screen's bottom edge. A slip plays a buff. Fix: Play keys 44 high, space or a rule before the Save bar, Save bar fixed to the screen's foot.
2. The swap chip on the bench Mid (x 360–385, y 570–595) is about 26 px and hangs off the row's corner. If it is the thing to tap, it is too small and at the far edge; if the row is, the chip is noise. Fix: the whole row taps; say so by making the row the outlined thing only. Also in Z: shirts are cropped to a 60 by 52 strip (y 192–240 and each row), collar and hem cut.

### Shared by X, Y and Z

1. **Card too far from the tap** (above). The worst thing on the page. Fix: bottom sheet.
2. **Save team is in the flow of the page, not fixed** (X y 868, Y y 1265, Z y 810), as far as the pictures show. Check this. Fix: a bar fixed to the foot once there is a change.
3. **Reset sits 16 px from Save team** (x 120–160 beside x 176–370): opposite actions as neighbours, and Reset is a small word about 20 high. Fix: move Reset to the bar's far left with a 44-high tap, or put it behind a confirm.
4. **Play keys about 32 high**, three across (X and Y y 266–297; Z y 757–787). Fix: 44 high.
5. **The menu** shows five of eight pages; "Leagu" is cut (x 348–390, y 77), which at least hints at more. Stats, Schedule and Live need a sideways scroll. Check it scrolls.
6. **LEC, the card's "Last 3 series" row** runs past the right margin: "v MKOI 15" ends at x 376 where the card ends at x 370 (LEC X y 1290; same in Y and Z). Fix: let the row wrap or drop the "v".
7. **Week 4 series is repeated in full** under the card (ten rows, X y 1410–1880): a long scroll on a phone for a list Home already has. A call for the UX reviewer.

### Three weakest (the page, whichever is kept)

The card's distance from the tap; Save team not fixed to the foot; small, close taps (Play, Reset).

### As a native app

The player card as a bottom sheet with Swap and Captain as its keys; Save team as a fixed foot bar; buffs behind one "Buffs" key that opens a sheet.

---

## Craig's calls

- **The menu on a phone:** all eight pages in two rows (N, 76 px on every page) or one row that scrolls sideways with three pages out of sight (Q, X, Y, Z, 38 px)? A third way, bottom tabs, is the native habit.
- **The Rift on a phone:** X's Rift does fit one 390 screen with 85-wide tiles, but only with very small type. Keep the Rift on phones with bigger type and fewer facts per tile, or use Z's list on phones and keep the Rift for wide screens?
- **LEC's ground on Home:** light gradient under dark text (N) or dark with teal (Q)? Part taste; the legibility point is the left edge only.

## Limits

This is a read of pictures, not a phone. Scroll feel, whether bars are fixed, whether the menu scrolls, and whether 14 px icons can be told apart need a real phone. The panel finds what is broken, generic or missing; it does not decide what is good.
