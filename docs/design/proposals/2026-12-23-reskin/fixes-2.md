# Fix round two: the pages drawn overnight

From panel five (`panel-5/findings-*.md`: FPL manager, layout, phone, visual). Every page's verdict was build after small fixes. This is the one fix round each page gets. `look.md` rules 13 to 21 are new and hold on every page: read them first.

## Contents

- One made-up season
- One set of player figures
- Every page
- Leagues
- Stats
- Schedule
- Live
- Following
- Series
- Left for Craig

## One made-up season

Every page shows the same moment unless its job is another one (Live shows Week 3 while it was being played; Series shows a finished Week 3 series).

| | LCK | LEC |
| --- | --- | --- |
| Competition | LCK Cup 2027 | LEC Winter 2027 |
| Last week | Week 3, Final: 109, Average 79, Highest 136 | Week 3, Final: 96, Average 71, Highest 128 |
| Next deadline | Week 4, Wed 7:45am (20 Jan), 9h 45m away | Week 4, Fri 4:45pm (5 Feb), 9h 45m away |
| Week 4's series | `window.HOME.data.series` in `shared.js`, Wed 20 to Sun 24 Jan | the same list in `shared.js`, Fri 5 to Sun 7 Feb |
| Later deadlines | Week 5 27 Jan, Week 6 3 Feb, Week 7 10 Feb, all 7:45am | Week 5 12 Feb, Week 6 19 Feb 4:45pm, Week 7 27 Feb 2:45pm |
| A league table's week column | Week 3 | Week 3 |

The week is never called Split 1 Week 3: it is Week 3 of the competition above.

## One set of player figures

Form is points per series over his last two gameweeks (spec/02), so it is a small number.

| LCK | Price | Form | Owned | Season |
| --- | --- | --- | --- | --- |
| T1 Faker (Captain) | ₩18.5m, up ₩0.2m | 11.0 | 46% | 58 |
| GEN Ruler | ₩16.0m | 9.4 | 38% | 56 |
| GEN Canyon | ₩15.5m | 8.4 | 29% | 50 |
| HLE Zeus | ₩14.0m | 8.0 | 31% | 48 |
| HLE Delight | ₩10.0m | 6.4 | 19% | 38 |
| DK Siwoo | ₩11.5m, up ₩0.2m | 5.9 | 12% | 35 |
| T1 kkOma (coach) | ₩7.0m | 3.9 | | |
| KT Bdd (bench) | ₩12.5m | 5.2 | | |
| KT Cuzz (bench) | ₩8.5m | 4.0 | | |

Faker's last three series: v BFX 10, v HLE 12, v DK 10. His Week 3 was 22, times 1.5 as Captain, 33.

| LEC | Price | Form | Owned | Season |
| --- | --- | --- | --- | --- |
| G2 Caps (Captain) | €11.6m, up €0.2m | 11.5 | 46% | 63 |
| KC Caliste | €10.9m | 10.0 | 14% | 60 |
| G2 Mikyx | €7.0m | 8.5 | 38% | 51 |
| MKOI BrokenBlade | €9.1m | 8.2 | 27% | 49 |
| MKOI Elyoya | €8.8m | 7.9 | 24% | 47 |
| TH Razork | €8.4m | 7.4 | 22% | 44 |
| FNC Vladi | €6.2m | 6.9 | 12% | 41 |
| NAVI Larssen | €7.6m | 6.0 | 9% | 36 |
| FNC GrabbZ (coach) | €4.4m | 3.7 | | |

Caps's last three series: v VIT 9, v KC 12, v SK 11.

On Stats every player's Form is his old figure halved.

## Every page

- Rules 13 to 21 of `look.md`.
- On a phone a row that opens ends in the same small arrow as Schedule's rows; a row that hides figures behind a tap is drawn once opened.
- A foot bar on a phone only where the page's one filled key lives.
- Something that changes or removes (Unfollow, Remove, Block, Cheer / Jeer) is a key 44 high on a phone, never an underlined word; the underlined link is for going somewhere.
- Best of 3, not Bo3.

## Leagues

1. Create a league and Join a league: both outlined, under Your leagues; no filled key on this page and nothing pinned on the phone.
2. Phone: Your leagues is one line a league (mark, name, rank, move); the table's first rows, yours among them, are in the first screen. The Captain (bar, code, name) sits on each row's second line after the manager's name; each row keeps its arrow. The league code and Copy link go inside Admin's menu on the phone.
3. Drop the 16 pts to 1st chip from your row: the head says it.
4. Captain column: one crest box width, so every code starts on one line; every crest 22px or more.
5. Private leagues' mark: no stock two-people picture; no mark, or the look's own.
6. Season / Split 1 / Split 2 are a filter: the filled segment (rule 17). The week column is Week 3.
7. The gold, silver and bronze tiles on ranks 1 to 3 stay as the approved picture has them (Craig's call, listed below).

## Stats

1. Head figure: the deadline and its countdown, as Schedule's head. The count (104 players) moves to the table's foot line, where 1–20 of 104 already says it.
2. Yours: the left bar and lifted ground on the row (rule 13). No dot.
3. Rank column: plain numbers.
4. Column heads in Series' words, on two lines where needed: Gold lead at 15, Solo kills, First blood, Deathless, Quadras, Steals.
5. Zeros in quiet ink.
6. Team code at the name's size, as Home's team-then-name.
7. Form halved on every row (see above); Faker 11.0, Caps 11.5.
8. Phone: a fourth picker, Sort (Pts), beside Team, Max price and Span, and the right-hand figure follows it; the role filter names each role under its icon; Owned sits flush right against the figure's band; each row ends in the arrow, and one row is drawn opened, showing the other figures as short label and figure pairs.

## Schedule

1. Week 4's LCK series are `window.HOME.data.series` (T1 v GEN is Sunday), on 20 to 24 Jan.
2. Yours: Home's marks on every fixture row (the lit time, your starters' role icons beside the team, the Captain's C), at 1440; on the phone the lit time alone, as Home's phone.
3. Each team's record sits tight against its code in quieter ink under a W–L head, so it cannot read as a score.
4. The week arrows are a pair of quiet outlined keys (rule 17).
5. One row height in both regions (rule 18); the shorter list ends short of News.
6. News: ruled rows with a small crest (22px or more) and the headline; no full-colour tile.
7. Best of 3. On the phone draw one row with two four-letter codes (MKOI v SHFT) and make it fit.

## Live

1. The live mark: a dark chip with a dot and Live in ink, once in the head, and the nav's dot (rule 19). Off the player rows.
2. A live player's row: his games in order (G1 4 · G2 1), then K/D/A as 3/0/2, and the big figure is this series' points and is the sum beside it; the Captain's sum is written once (5 × 1.5).
3. Rest of your week: each row carries his series line as Home's slot does (Wed v DK 2–1, or Sat v NS still to come); the bench is listed.
4. The series is named once, in the head; the right column's own T1 v DK line goes, and the stream's poster stays.
5. Streams at 1440: the chosen stream and More, as the phone. A stream that is off says Off.
6. Phone: the cup and week sit beside the title, the scorebug has the second line alone; the whole Highest cell is the tap.

## Following

1. Accept is outlined; this page has no filled key. On the phone Requests is one row, Requests 2, that opens (drawn closed), so the feed starts in the first screen.
2. The Following and Followers lists fold behind the head's two counts (Following 3 ›, Followers 5 ›) at 1440 and on the phone; the feed takes the page's width, with Requests beside it at 1440. Draw the feed as the page, the lists closed.
3. Remove alone on a follower's row, as a quiet key; Block lives behind it. (Only relevant if a list is drawn open: it is not.)
4. Cheer / Jeer is an outlined key at the row's right, 44 high on the phone.
5. A buff in the feed is the buff row's icon and name from Pick Team (Double Captain, Limitless), never a yellow block; a Double Captain's sum reads × 2.
6. The past deadline in the feed is a dated quiet line (Deadline 13 Jan 7:45am), not Home's bar.
7. The transfers column head reads Gain so far.
8. Week 3 is Final (rule 14's chip). Managers are named team first (rule 16).
9. A feed row leads with a part from the look: the two crests at 28px or more, and the Captain's disc at Home's size.
10. Phone: the back link to Home at the top, as Series has its own.

## Series

1. K/D/A written 2/1/7 in the game cells; no small pictures (rule 15).
2. The event marks on the spine all in one ink; Gold lead at 15 must not look like the Captain's disc.
3. No Captain's C on Series and no ×1.5 in You: You is your players' own points, so it adds up from the page (spec/12, Craig). An earlier line here asked for the C and the sum; that was wrong and is undone.
4. Events rows near 52 high, so the list ends by about 830 at 1440. Counts are written as games (G1 G2) for players and coaches alike.
5. Left-hand names start at one line (the team bar on the outer edge, 16 in on the phone); the figures alone sit against the centre.
6. LEC Player stats: the per-game squares are quiet; the white chip is kept for the fall alone.
7. Phone Player stats: each row ends in the arrow, and one row is drawn opened (a line a game: champion, K/D/A, points); the closed row writes his games in order (G1 4 · G2 6).
8. Best of 3. The back link is 44 high on the phone.

## Left for Craig

- Gold, silver and bronze tiles on a league's top three, when gold is the Captain's colour: keep or plain numbers.
- Live's colour: a dark chip for now; a colour of its own is his call.
- A head figure on every page, or only where one is worth the size (Following's is two counts; Settings and Help have none).
- Phone: two nav rows at the top (as drawn) or bottom tabs (the old plate, 30 Nov). It settles whether a page may pin keys at the foot.
- Live on a phone: whether the stream stays on screen while the points scroll.
- Other states not drawn in this look (a series before it starts, live and 2–1; Live with nothing on; an empty feed).
- Following: a way to find a manager from the page, and a week total for the people you follow.
