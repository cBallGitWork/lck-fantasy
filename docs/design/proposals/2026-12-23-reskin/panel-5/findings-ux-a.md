# Panel five, UX, batch a

Lens: layout, density, scan speed, the rules in `look.md`. All 26 pictures opened (four a page, six for Series), after the five baseline ones. Type sizes and crest sizes were checked in the pages' styles: nothing under 12px but one glyph (Following, below), no crest under 22px.

Best to worst: Schedule, Leagues, Series, Live, Stats, Following. Following is worst because it breaks rule 1 twice on one screen and its phone opens on admin, not the feed.

## Leagues

**Verdict:** build after small fixes.

1. Create a league, 1440 right column foot (x 1037, y 813) and the phone's pinned foot bar: the page's one filled key is a once-a-season job, and on the phone it holds a 76px bar over the table for good (rule 1). Fix: both keys outlined at the foot of Your leagues, nothing pinned on the phone.
2. Your row, 1440 (x 381, y 390; LEC y 436): the "16 pts to 1st" chip repeats the head figure 250px above it, and as an inverse filled chip it is louder than the row's own total. Fix: drop the chip; the head says it.
3. Captain column, 1440 (x 522 to 700): a crest on a pale disc is wider than one without, so the codes do not line up (DK, KC, MKOI start 6px right of GEN, T1, G2). On the phone the column is gone, with no way to reach it. Fix: one crest box width; on the phone, the Captain as a second line under the manager.
4. Ranks 1, 2, 3 (x 56, y 344 to 436; phone too): gold, silver and bronze tiles. Gold is the Captain's in this look, and a Captain column sits in the same table. Craig's call, below. Fix if no: plain numbers, as 4 to 12.

## Stats

**Verdict:** build after small fixes; the phone needs a stat picker drawn.

1. Phone, the table head (PTS, x 325, y 411) and every row: only Pts is shown. The eleven other columns (Games, K, D, A, GD@15 and on) and any sort but Pts cannot be reached. Fix: the head becomes a picker (Pts, then the others) that swaps the right-hand figure and sorts by it.
2. The dot after some names (1440: Faker x 275 y 376, Ruler, Canyon, Zeus, Delight, Siwoo; phone the same): a 6px dot with no label. It matches Home's lineup, so it means yours, but nothing says so and a legend is banned. Fix: mark your players the way Leagues marks your row (bar and lifted ground).
3. Right six columns, 1440 (Solo kills to Obj. steals, x 1040 to 1390): zeros in the same ink as figures. In Quadra+ and Obj. steals most rows are 0, so the few that are not cannot be picked out. Fix: zeros in quiet ink.
4. Rank column (x 48, every row; phone too): 1st to 20th. Rule 8 keeps the ordinal for a rank said on its own, and Leagues' table uses plain numbers. Fix: 1 to 20.

## Schedule

**Verdict:** build after small fixes.

1. Fixture rows, both ends (1440 x 222 and x 673; phone x 45 and x 322): each team's win-loss record with no head. "4–2 HLE 8:00am DK 3–3" reads as two scores, and will read worse on Results, where a real score joins it. Fix: a W–L column head over each side, the figures in quieter ink.
2. Every fixture row: nothing marks a series your players are in. Home's Week 4 Series lights the time and sets role icons by the team; here all ten rows are alike, so the manager's first question on this page takes reading every row. Fix: Home's row, whole.
3. Week stepper (1440 x 48 to 272, y 275; phone y 343): the left arrow has a quiet line, the right a bright white frame. A frame means tapped (rule 3), and the two are the same control. Fix: both the quiet outline; grey only when there is no week that way.
4. Row height, 1440: 58px in the LCK, 68px in the LEC, stretched to meet the News column. A part must be the same size in both regions. Fix: one row height; let the shorter list end short of News.

## Live

**Verdict:** build after small fixes.

1. LIVE chips (1440: head x 373 y 180, three player rows x 1208, the nav's dot; phone the same): filled in the act colour, peach in the LCK and orange in the LEC, where it matches the filled key. None can be tapped. Four of them, three on rows under a head that already names the live series. Fix: Live gets its own mark, not the act colour (Craig's call, below); once in the head, off the rows.
2. Live series rows, right column (1440 x 1110 to 1390, y 318 to 525): "G1 4 · G2 1" beside a big 25; "G1 2 · G2 0" beside 10. The big figure is not the sum beside it and has no label. Check this: if it is the week so far, the row mixes two totals; if it is the series, the sums are wrong. Fix: the big figure is this series, and adds up.
3. Rest of your week (1440 y 620 to 860; phone y 885 to 1100): a figure and no word on whether the player has finished or still has a series. Zeus 14 may be final or half a week. Fix: the starter slot's series line (Sat v NS) under the name.
4. Stream keys (1440 y 770 to 865): seven boxes in two ragged rows for one choice; the phone does it with one key and More. Taste. Fix: the chosen stream and More, as the phone.

## Following

**Verdict:** build after small fixes.

1. Accept keys (1440 x 1190, y 269 and 341; phone y 298 and 362): two filled keys, one more with each request, on a job that is not what you came for (rule 1). On the phone Requests sit above the feed, which starts at y 430; ten requests and the feed leaves the first screen (rule 10). Fix: Accept outlined; on the phone one row, "Requests 2", that opens.
2. Buffs in the feed, drawn two ways: "Limitless" as bold words (1440 x 264, y 563) and "BIG CAPTAIN" as a yellow filled chip (x 630, y 981; phone y 1590). The look bans a yellow block. Check this: Pick Team names its buff Double Captain, and the sum beside Big Captain still reads × 1.5, the same as a plain Captain two rows up. Fix: one buff mark, icon and name as on Pick Team's buff row.
3. Phone, Cheer / Jeer (x 276, y 491, 627, 973): a text link about 24px high, the one thing you tap in the feed. The list links below were raised to 44; these were not (rule 11). Fix: 44 high.
4. Followers rows (1440 x 1259 to 1392; phone x 250 to 374): Remove and Block side by side, 37px apart, in the same accent underline as Cheer / Jeer. Two actions that cut someone off look like the friendly one. Taste in part. Fix: quiet ink for both, Block behind Remove's row menu or set apart.

Small: the Captain's C in the feed is an 11px glyph in a 20px disc; Home's is larger.

## Series

**Verdict:** build after small fixes.

1. Phone, Player stats (y 615 to 1010): each player keeps only "4 + 3". The champion and kills, deaths and assists of each game, all on the 1440 picture, cannot be reached. Fix: tap a row to open its two game lines beneath.
2. Events tab, 1440 (y 413 to 1035): eight rows 78px high for one line of chips each, content hugging the 190px spine with 300 to 400px of nothing either side on most rows. The list runs past 900px; the Player stats tab ends at 920. Fix: rows near 52px, so the list ends by 830.
3. Player stats, 1440, game cells (x 62 to 340 and x 1103 to 1380): kills, deaths and assists as three 14px icons (sword, skull, hand). A legend is banned, Stats writes K, D, A and Live writes 3/0/2. Fix: 2/1/7, as Live.
4. Left team's names, Events at 1440 and both phone tabs: set right-aligned to the spine, so the team bars sit at a different x in every row (1440 x 99 to 513; phone x 22 to 80) and never form a column. Taste in part. Fix: on the left side put the bar on the spine side, mirrored.

## Across pages

1. Yours is marked three ways: a left bar and lifted row (Leagues), a 6px dot (Stats), a filled chip (Series, and "You 22"). Live and Following mark nothing.
2. Final and Not final are drawn three ways: a white filled chip under the figure (Home, Series), a dark filled chip beside the label over the figure (Live), an outlined chip beside the section head (Following).
3. A manager is named three ways: team name bold then manager quiet, on one line (Leagues); manager bold over team name (Following); first name alone (Home's Following).
4. A player in a row: bar, crest, code, name on Stats and Leagues; bar, code, name on Home, Live, Following and Series. Kills, deaths and assists also come three ways (Series finding 3).
5. The week does not agree: Home has Week 3 final and Week 4's deadline in 9h 45m, with LCK deadlines in April; Leagues' column is Week 14; Live and Following have Week 3 not final; Schedule's LCK Week 4 is 20 to 24 Jan. A manager moving between pages would notice.

## For Craig

1. One mark for yours, on every page. Recommended: the bar and lifted row where it is a whole row, the filled chip where a player sits inside a line; the dot goes.
2. Live's colour. It now borrows the act colour. Options: a dark chip with a dot in ink, or a colour of its own added to the look.
3. Gold, silver and bronze tiles on ranks 1 to 3 in a league table, when gold is the Captain's. Keep them, or plain numbers.

## Limits

The panel finds what is broken, generic or missing. It does not decide what is good. Not judged: any state not drawn (Results, Standings, Teams, Coaches, Per game, no live series, an empty feed), contrast by measurement, and tap heights beyond what the pictures and styles show.
