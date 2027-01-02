# Plate: the design standard

**Contents:** [The look](#the-look) · [Frame](#frame) · [Type](#type) · [Colour](#colour) · [Parts](#parts) ·
[Rules](#rules) · [States](#states) · [Words](#words) · [Never](#never) · [The phone](#the-phone) ·
[Accessibility](#accessibility) ·
[Decided](#decided)

Building or drawing something new: start at [ui-guide.md](ui-guide.md), which says what to reach for, with pictures.

Every screen is drawn to this file. An approved picture in [approved/](approved/README.md) settles a
screen's layout (what sits where); this file settles how it is drawn (frame, type, colour, parts,
words).

The look is the reskin's, approved on all sixteen pages at once (Craig, 24 Dec 2026, "All pages are
right"). It replaces Arena, the look of 19 Nov 2026. This file was written from those pictures, so
where it and a picture of 24 Dec disagree, the picture wins and this file is corrected. Two pages are
the reference, [approved/home/page.html](approved/home/page.html) and
[approved/pick-team/page.html](approved/pick-team/page.html): a part is copied from them, never drawn
from memory.

## The look

> One design in two palettes. The LCK: a violet-black ground, white ink, orange only where you
> act. The LEC: a blue-to-teal ground, navy ink, the same orange where you act. A wide display face for
> the page's one head figure, its titles and its players' names. A team's colour at full strength:
> a shirt on a tile of it, a bar of it before a player's name. Square corners, thin rules, no card
> round a section, and no hangul in the interface.

- Every part is in the same place at the same size in both regions. A region changes the colours and
  the one backdrop behind a page's head figure (the LCK's brush stroke, the LEC's slanted bands),
  nothing else (Craig, 23 Dec 2026: one design to build and to learn).
- The LEC keeps its broadcast's blue-to-teal; a dark LEC was drawn and turned down (Craig, 23 Dec 2026).
- It reads as League through roles, shirts, crests, series and the way stats are written, with none
  of Riot's artwork. FPL gives the structure, never the look.

## Frame

- Drawn at 1440 and at 390, in both regions: four pictures a page.
- The page is 1440 at its widest; Transfers, whose list wants the room, fills a window up to 1920. The top bar is 72
  high with 48 each side, and up to 1920 wide on every page so it never moves between them (Craig, 26 Dec 2026); on a phone the sides are 16.
- The head: the page's name, or your team's name, at the left; the head figure on its backdrop at the
  right. On a phone the head figure keeps the width and the backdrop.
- Under the head, sections: on a page of several, each section's head on a band (Parts), then ruled
  rows. No box round a section. Sections end level across columns, with no dead stretch under one.
- The thing you act on is in the first screen: above 900 at 1440, in the first 844 on a phone.
- The foot is Riot's notice with Help, Privacy and Terms at its right, on every page.
- Gaps come from one scale: 4, 8, 12, 16, 24, 32, 48, 64. A gap in a reference page that is off
  the scale takes the nearest step when its page is built.

## Type

- Two families. Unbounded, the wide display face: a page's head figure, its title, section heads, a
  big total and player names. Pretendard for everything else.
- Section heads are display capitals, weight 900: 20 on a band, 18 on a band on a phone, 16 with no
  band. Labels are small capitals (13, weight 800), never letter-spaced: the design check fails capitals with tracking. Body is 16, weight 500. Figures
  are tabular.
- Nothing under 12. A player's name is one size within a set, never shrunk to fit: the layout gives
  it room.
- Eleven sizes, each with one job: 12 a table's head, a tag, the smallest note; 13 a small-capitals
  label; 14 secondary lines, chips, the foot; 16 body words, the top bar, a section head, a key;
  18 a player's name in a row, a band's head on a phone; 20 a band's head; 22 a row's figure, a sub-head; 30 a big figure in a
  row, a name on a card; 52 a page's name in its head, a head's smaller figure; 96 a big total;
  168 Home's countdown. A size in a reference page that is off this list takes the nearest when
  its page is built.
- Six weights: 300 the loser's code and figure in Series' head, 500 body, 600, 700, 800 labels, 900 the
  display face's heads.

## Colour

Colours are named by their job, one set a region. Each job's name below is its CSS name, held in
`src/theme/` (`league.ts` for a region's, `game.ts` for the ones every region shares), and nothing
outside `src/theme/` holds a colour (Craig, 16 Nov 2026). `theme.test.ts` checks the site draws with
this table.

| Job | LCK | LEC | Use |
|---|---|---|---|
| `--ground` | #1B1730 | #4F8BF0 to #35E0C4, left to right | the page |
| `--ground-flat` | #1B1730 | #42B6DA | the ground as one colour, for a line or a cut-out that can't run between two |
| `--ink` | #FFFFFF | #0B1238 | words and figures, rules that carry weight, the chosen tab, the focus ring |
| `--on-ink` | #1B1730 | #FFFFFF | words on a fill of ink |
| `--quiet` | #DEE1F3 | #13224F | secondary words, a role icon's quieter parts |
| `--off-ink` | pale sky at 74% | navy at 90% | an off key's words, a figure that doesn't count |
| `--lower`, `--lower-far` | pale sky at 60% | navy at 80%, navy at 70% | the lower figure of a pair in Compare, the second player's a step thinner where the LEC's ground is paler |
| `--lower-head`, `--lower-head-far` | pale sky at 66% | navy at 72%, navy at 62% | the same in Compare's head figure, on its backdrop |
| `--off-on-bar` | pale sky at 74% | #0B1238 | a figure that doesn't count, on the quiet tint: a dropped game (rule 29) |
| `--bar` | pale sky at 10% | navy at 10% | the quiet tint: a row's ground, the phone's nav rows, small tiles and keys |
| `--band`, `--band-ink` | #4338A8, #FFFFFF | #0B1238, #FFFFFF | the band a section's head stands on, and its words |
| `--band-rule` | white at 22% | white at 22% | the line between two rows on the band: the phone's More |
| `--strip` | pale sky at 14% | navy at 11% | the strip a group inside a section stands on: a day, a week, a table's head, Series' totals |
| `--mine` | pale sky at 15% | white at 36% | the lifted ground of a row that is yours |
| `--rule` | pale sky at 28% | navy at 30% | thin rules |
| `--act` | #FF5A1F | #FF5A1F | where you act: the one filled key, the rule under a link |
| `--act-ink` | #1B1730 | #0B1238 | the words on the filled key |
| `--plate` | #353058 | #0B1238 | the dark plate: the warning's bar, a tile's strip |
| `--plate-ink`, `--plate-quiet` | #FFFFFF, #DEE1F3 | #FFFFFF, #C9D5EC | words on the plate, and its quieter words |
| `--chip` | #0E0B1D | #FFFFFF | the flat chip under a rise or a fall; the letter on a win's or a loss's square |
| `--series-square` | #0E0B1D | navy at 10% | the quiet square: under a game's points and an event's mark on Series, a group's mark on Points |
| `--up`, `--down` | #3DD68C, #FF5C61 | #08733A, #C2182B | a rise and a fall, with ▲ or ▼; a win's and a loss's square, with its W or L |
| `--star` | #FFD24A | #8A5F00 | Star's star |
| `--lit`, `--lit-ink` | #5145C8, #FFFFFF | #0B1238, #FFFFFF | the lit time of a series you have players in, your own points on Series; a player's points from a game or a series on Points and both full cards (Craig, 2 Jan 2027); the higher points of a line on Compare |
| `--shirt-line` | #FFFFFF | #FFFFFF | the line round a shirt on its team's colour |
| `--keyline` | #1B1730 | #0B1238 | the hair of dark inside that line, and the whole line on a near-white tile (DK) |
| `--keyline-pale` | white at 62% | white at 62% | a team's bar's edge on the dark plate |
| `--bar-edge` | none | navy at 45% | the line that holds a pale team bar off a pale ground |
| `--frame`, `--frame-ink` | #F4F5FC, #1B1730 | #FFFFFF, #0B1238 | the frame round a tapped slot and those it can swap with, the swap mark; the words on it |
| `--wash` | #1B1730 | #F2F7FC | what a lowered tile fades towards |
| `--scrim` | near-black at 72% | navy at 64% | the page behind a sheet |
| `--screen` | #07060F | #0B1238 | a video's own dark |
| `--motif-a`, `--motif-b` | violet-blue at 62%, pale sky at 16% | navy at 9%, white at 20% | the backdrop behind a head figure: the brush stroke, the slanted bands |
| `--captain`, `--captain-ink` | #F2C230, #1B1730 | #F2C230, #1B1730 | the Captain's C and its letter |
| `--warn`, `--warn-ink` | #FFE14D, #17152B | #FFE14D, #17152B | the warning's words and triangle, always on the dark plate; the mark inside the triangle |
| `--buff-remake`, `--buff-limitless`, `--buff-captain`, `--buff-ink` | #3DE0C8, #FF8AD1, #FFC62E, #1B1730 | #3DE0C8, #FF8AD1, #FFC62E, #1B1730 | each buff's own tile, and its mark on it; grey once it is played or can't be (Craig, 1 Jan 2027) |
| `--cheer`, `--jeer`, `--cheer-ink` | #0F7A3D, #B81F2E, #FFFFFF | #0F7A3D, #B81F2E, #FFFFFF | the tile of a cheer and of a jeer on Following, and the thumb and word on it (Craig, 1 Jan 2027) |
| `--alert` | #FFE14D | #0B1238 | a warning's words straight on the ground: a hit in the confirm window, a buff's "Can't be undone", a region in its last day; the triangle beside them stays yellow |
| `--disc` | #FFFFFF | #FFFFFF | the pale disc behind a crest that would sink into its ground |
| `--google`, `--google-ink` | #FFFFFF, #1B1730 | #FFFFFF, #1B1730 | Google's sign-in key and its words |
| `--discord`, `--discord-ink` | #5865F2, #FFFFFF | #5865F2, #FFFFFF | Discord's sign-in key and its words |

Pale sky is #DEE1F3, navy #0B1238.

- The act colour is spent only where you act. A page has one filled key.
- Green and red are a rise and a fall, in both regions, always on the flat chip so they keep their
  contrast (Craig, 23 Dec 2026), and a win and a loss (Craig, 31 Dec 2026). Rule 22 has the one
  exception, who to root for on Series. A minus score, add, remove, sell and the bank are ink.
- A win or a loss is a solid square, green or red, its W or L in `--chip`, on the player card, the coach
  card, Points' small card, Compare's last 3 (Craig, 1 Jan 2027) and, smaller, Standings' last five alone (Craig, 31 Dec 2026). The score beside it stays ink, and the square is
  never beside a price's or a rank's move, in the same row or the next column.
- In the LEC, white is the ground of a rise or fall chip, the letter on a win's or a loss's square, and the ground of a swap waiting on Transfers: who was bought, and
  the swap's plate in the foot, stand on `--frame` in both regions until confirmed (Craig, 30 Dec 2026).
- Yellow is the warning's and gold the Captain's. The warning is dark with yellow words, never a
  yellow block: yellow is two LEC teams' colour.
- A team's colour is used at full strength, never as a wash: a shirt's tile, a player's bar,
  the head of a sign-up window (Craig, 31 Dec 2026), and the line under a series' head, half each
  team's (Series, Live, Compare).
- A league table's ranks 1 to 3 sit on gold, silver and bronze tiles (Craig, 27 Nov 2026; kept).
- Overall's tier mark is Flol's winged crest in its tier's colour, its name always beside it
  ([approved/tier-crests/](approved/tier-crests/README.md)); the tier colours are unchanged.
- Never colour alone: a rise also has ▲, a fall ▼, a win its W, a loss its L, live a dot and the word, the warning its triangle.

## Parts

Each part is drawn one way on every screen. A part not listed here comes from the page's own
approved picture.

From Home ([approved/home/](approved/home/README.md)):

- **Top bar:** Flol's logo ([approved/logo/](approved/logo/README.md)), 24 high, 17 on a phone; the eight pages (Home, Pick Team, Transfers, Points, Leagues,
  Stats, the league's page as `LCK` or `LEC`, Live), then `Rules`, Help's Rules tab (Craig,
  24 Dec 2026), the one you are on bold with an ink underline; the LCK / LEC switcher with
  its badges and each region's time left; the account menu under the team's name: My profile, Settings, Help, the page you are
  on in bold. A long name is cut, never its ▾ (Craig, 31 Dec 2026).
- **Head:** a name at the left, the head figure on its backdrop at the right.
- **Keys:** the filled key and the outlined key. An off key is grey: quiet words, a quiet line.
- **A link:** bold, with a rule in the act colour under it, ending `›`. Data never has either.
- **A move chip:** ▲ or ▼ and the figure, green or red, on the flat chip.
- **The warning bar:** the dark plate, a yellow triangle and yellow words (`Not starting`).
- **The starter slot:** role icon and role; the shirt on a tile of its team's colour, with a white
  line round it; the team's bar, code and the name; a line for each series with its day. The Captain's C is
  round and gold.
- **The lineup** (Craig, 26 Dec 2026), the same on every page: `Week 4 lineup` on a band; the seven in
  one row of equal columns, a rule between two, no gap before Flex and Coach; the team's bar beside its
  code over the name, with no crest of his own; then, straight under, the bench's one strip, its name and
  its two players. Home alone has this row on a desk; every other page has
  the player row, below (Craig, 26, 28 and 30 Dec 2026). On a phone rows, the shirt first, then the role's icon, and `Bench` on a strip, its
  two the starters' own row with their order by the role, `1 · Mid`, in Rift view too (Craig, 28 Dec 2026). Beside a
  card the slots are smaller, and each page keeps its own facts under the name.
- **The player row** (Craig, 30 Dec 2026), the same wherever players are listed to pick, set or read a team: role icon
  and role; the shirt on its team's colour; the team's bar, code and name, his news or the C beside it; the week, a
  line a series (`Wed v DK W 2–0`), the day in plain weight and the code in bold, no crest; then price, then points. 44 high.
- **A roster's row** (Craig, 31 Dec 2026): the player row's role, shirt, bar, code and name, then the price, 44 high,
  under a strip that names Player and Price: Schedule's Teams.
- **How hard an opponent is** (Craig, 30 Dec 2026): the number 1 to 5 in a small square, its fill growing with
  it: 1 and 2 bare, 3 the strip's colour, 4 a mid fill of ink, 5 solid ink. Never an outline, never green or red.
- **The bench row** (Craig, 2 Jan 2027): one on Home and both Rift views: shirt tile, `1 · Mid` over the bar, code and
  name, then his series as a starter's, a line each with its date and crest.
- **The band** (Craig, 25 Dec 2026): a section's head on a solid bar, 48 high and as wide as its
  column, edge to edge on a phone, with 28 to 44 of air above it; its count, week or link stands on it.
  On the long pages only: Home, Pick Team, Transfers, Points, Following, a profile, the player and
  coach cards, Live, the league's page, Help, the landing page's four steps, Compare, Price changes (Craig, 1 Jan 2027) and Settings (Craig, 2 Jan 2027). Stats, a
  league's table and the front door have none. The two cards' bands are 44 high, their heads 18.
  A tapped player's head on Points and Pick Team is a band too, his shirt's tile at its edge (Craig, 28 Dec 2026).
- **Tabs on the band:** Series' two tabs stand on it, the open one underlined in the band's ink.
- **The strip:** a group inside a section, 28 to 34 high, its label in body type.
- **A shut section, on a phone:** the week's series on Home, Pick Team and Points is its band alone,
  with an arrow; a tap opens it. So is Your week on Points (Craig, 26 Dec 2026).
- **A crest** stands bare, never on a square; a small one that would sink into the ground keeps its
  pale disc (Craig, 25 Dec 2026). A shirt keeps its tile of the team's colour.
- **A section head** with its link, and **a ruled list row**.
- **A row with a big figure.**
- **The series list,** mirrored about its time; on Schedule a size up, 52 high, with each side's record.
- **The Overall line,** with the tier crest.
- **The foot:** Riot's notice and the three links. On a phone, the foot bar.

From Pick Team ([approved/pick-team/](approved/pick-team/README.md)):

- **The starter slot with its price;** its tapped, can-swap and lowered states; the swap mark.
- **The player card:** headline, price and move, the stat rows with rank, the last three series, the
  Captain state, Full card.
- **A buff row** with its Play key; on Transfers, its `i` and Play in the act colour.
- **The save bar:** the count of changes, Save team, Reset, pinned to the window's foot.
- **The phone's short player rows** and its one-row foot bar.

Artwork that is fixed and never redrawn: Flol's logo and icons
([approved/logo/](approved/logo/README.md)), team crests and shirts
([approved/crests/](approved/crests/README.md), [approved/shirts/](approved/shirts/README.md), the
LEC's in [approved/lec-crests/](approved/lec-crests/README.md) and
[approved/lec-shirts/](approved/lec-shirts/README.md)), the role icons, the tier crest, the region
badges and the flags ([approved/regions/](approved/regions/README.md)), a fact's mark (Star, Flop,
Killer, Most captained, Most bought, Most sold) and a scoring line's mark on Series.

## Rules

The numbers are the ones the pages' notes cite.

1. A page's one filled key is the thing you came to do. Everything else is outlined or a link, but a
   buff's Play on Transfers, filled too (Craig, 1 Jan 2027, "Needs a colour button").
2. An off key is grey: quiet words, a quiet line, no accent.
3. A frame means tapped or can-act-with, nothing else. After a tap, everything ruled out is lowered,
   without a shirt turning muddy.
4. A player is written team then name (T1 Faker), with his team's bar; never bare.
5. A crest is 22px or more, or it is not drawn and the bold code stands alone. A crest that sinks into
   its ground gets a pale disc or keyline.
6. A role icon is 20px or more in full ink.
7. A shirt on a tile has a solid white line round its own shape, over a hair of dark: 1.5 on a small tile,
   2.5 on a big one (Craig, 31 Dec 2026). On a near-white tile, where white can't show (DK), the line is dark;
   contrast with the tile decides, never the team's name.
8. A league rank is a place wherever it shows (2nd; 1,402nd; 48,211th), as spec/12 (Craig, 1 Jan 2027,
   over 17 Nov's plain numbers; the older pictures have those). Stats' rank column stays a plain number. A day always shows with its date, then the time (Wed 27 Jan 7:45am); a
   player's row, for space, has the date alone in figures (27/01) (Craig, 31 Dec 2026). No time zone is shown.
9. Square corners, thin rules, no card round every section. Sections end level across columns; no dead
   stretch under a column.
10. The page fits its job in the first screen: at 1440 the thing you act on is above 900px; on a phone
    the first 844px holds it.
11. Phone: nav rows and keys 44 high; a foot bar is one row; long lists become rows, never a table
    squeezed down.
12. Labels and data only. A screen never explains itself.
13. Yours is marked one way. A whole row that is yours (your row in a league table, your player in a
    stats table) has the left bar and the lifted ground of Leagues' own row. On Series, where a row is
    two teams' players, his half is lifted, its edge at the outer end; among an event's names, his name alone
    is (Craig, 31 Dec 2026; was a purple chip). A series you have players in has its time
    lit, with their role icons beside the team, as Home. No dot, no other mark.
14. Final and Not final are one chip: filled, set by the figure it speaks for, as Home's Final.
15. Kills, deaths and assists are written 3/0/2 under the heads K D A; never three small pictures. A
    stat has one name on every page: Gold lead at 15 (GD15 in a game's run of lines; Craig, 2 Jan 2027), Solo kills, First blood, Deathless, Quadra+
    (Quadras and Pentas as two events on Series), Steals. A player's games are written in game order
    (G1 4 · G2 6). A Captain's sum is written once by his total, `12 × 1.5`.
16. A manager is named by their team's name alone, in bold; no page shows a manager's own name
    (spec/08, Craig, 24 Dec 2026).
17. A page's tabs are display capitals with an underline (Schedule's Fixtures row). A filter is a
    filled segment (Schedule's Groups row). Arrows that step a week are a pair of quiet outlined keys;
    a frame is never used to say which way is open.
18. A part is the same size in both regions: a row's height never stretches to fill a column.
19. The live mark is a dark chip with a dot and the word Live in ink, once in the head, and small on
    the strip of each of your players in the game being played (Live); it is not the act colour.
20. On a phone the head figure keeps the width and the backdrop, as Home's phone head; it is never
    shrunk to a stub.
21. One made-up season on every page: Week 3 is final and Week 4's deadline is next, on the dates and
    series of Schedule's Week 4; a player's price, owned and season total are the same wherever
    he is shown.
22. Green and red are a rise and a fall, and a win and a loss on the square of rule 25, and nothing else, with two
    exceptions: on Series, who to root for is green for and red against, on the flat chip, its sign with it
    (spec/12, Craig, 9 Dec 2026; kept 31 Dec). A cheer's and a jeer's tile on Following have a green and a red of their
    own (`--cheer`, `--jeer`), never the chip's. A minus score is ink. Add, remove, sell and the bank are ink: an
    ink `+` or `×` on the quiet key. In a list of players to pick only your own are
    lowered, each with `×` (spec/12, Craig, 31 Dec 2026): a pick Flol refuses says why as a warning on
    that player's row (Craig, 26 Dec 2026).
23. A frame means tapped and nothing else is framed: not a counted game, not a locked choice, not an
    add key.
24. In the LEC, white is the ground of a rise or fall chip and of a swap waiting on Transfers; small tiles, squares and
    keys sit on the quiet tint.
25. A series result is plain words in ink (`W 2–1`), with no chip. On the player card, the coach card, Compare and
    Points' small card its W or L, and each game's, is a solid square, green or red, the score still in
    ink; a live or level series has none (Craig, 31 Dec 2026). Standings' last five are the same square, 20 across.
26. One list to pick players from, on Transfers and the front door: a table at the right at desktop width, on the
    role of the slot in play, its heads sorting it; the roles in words; the team's code at the name's size; the
    week's series by day; remove under the shirt, never on its corner.
27. One played week, on Points and a manager's profile: points in display type under the name, the
    head figure bare with Average and Highest beside it, and on Points Perfect score, uncounted figures
    quiet. Points' tile shows the total, never a series' points (spec/12, Craig, 27 Nov 2026); in their lists each
    series stands with how it ended, a row a player.
28. The foot is Riot's notice with Help, Privacy, Terms at its right, on every page. A whole-screen
    sheet on a phone pins its top row (name, Close). The save bar is Pick Team's; Transfers'
    says the next step and lists the swaps not confirmed, each on a plate with its own undo. A row of your
    leagues is 58 high.
29. A game that doesn't count looks one way everywhere: greyed (`--off-on-bar`) at a lighter weight
    (`--w-dropped`), with no square behind it and never struck through (Craig, 31 Dec 2026). The LEC's quiet ink is
    full navy, so that words keep their contrast on its blue and green; there the weight and the missing square say it.
30. One order for the columns of a list of players: next series, price, points, owned. A page may leave one out,
    never swap two (Craig, 31 Dec 2026).

## States

Carried from the plate before this look; the pictures of 24 Dec do not draw them, so each is drawn
in this look's parts when it is built.

- **Hover:** a row takes the quiet tint; a link or key its underline or edge.
- **Focus:** a 2px ring, always shown on anything you can press or type in, in a colour that reaches
  3:1 on both grounds. Never round a page's title.
- **Disabled:** rule 2's off key, with the reason beside it (`No changes`).
- **Loading:** the layout drawn with quiet bars where figures go; no spinners. Between two pages, the one you are on stays up until the next can draw, the top bar underlining the next at once. After three seconds, or on a first visit, the next opens on its own title over the bars, never an empty page (Craig, 31 Dec 2026). A switch of region holds the page the same way, though it loads the site anew.
- **Empty:** a title and at most one short line (`No moves yet`).
- **Error:** a title and one line, and `Try again ›` where trying again can help. Every error
  carries a warning triangle, so colour is never its only sign (Craig, 28 Nov 2026).
- **Motion:** 150 to 250ms, ease-out; a changed live figure fades in. With reduced motion, nothing
  moves.
- **Modal** (a card, a sheet): a dimmed page behind, a close key top right, Esc closes, focus stays
  inside. On a phone a whole-screen sheet pins its top row (name, Close).
- **Poster** (news that opens by itself, such as [the playoffs pop-up](approved/playoffs-popup/)): a
  modal 1,040 wide in the middle of the window, a heavy ink edge all round, its title in the largest
  display size on the region's backdrop; the whole screen on a phone. It waits for an open sheet or a
  change not saved. [The sign-up windows](approved/sign-up/README.md) stand in the same frame, the
  favourite team's colour across the head.

## Words

Prose (Help, and any page that explains in sentences) is written as a friend who plays would explain
it (Craig, 17 Nov 2026, the Help round):

- Full sentences to "you", with contractions; one rule per sentence, condition first.
- Plain words, not labels: "your first bench player", never "bench 1".
- A game term gets a few words of explanation the first time it appears, in the same sentence.
- Where a rule could trip someone up, one worked example with real names and numbers, starting "Say".
- Cut anything a reader doesn't need to play.

Everywhere:

- UK English. A label's words are written in sentence case (`Live`, `Not final`); where this look
  sets a label or a head in capitals, the type does it, never the words.
- The shortest label that's still clear: `Pts`, `Owned`, `Price`.
- A state is a word or a chip, never a sentence.
- No line explains what a manager already knows, what a page is for, or what a control does
  when its label says it. Flol's own rules (Captain ×1.5, the team cap) are named where they apply.
- Absence is `—`, never `0`.
- Money as `₩18.5m` in the LCK and in euros in the LEC (spec/02, spec/16). Times in the viewer's
  own time, am/pm in lower case with no space or leading zero (`8:00am`, `10:30pm`) (Craig,
  19 Nov 2026). Game clocks (`12:04`) stay as they are.
- One name per thing on every screen: Captain, never Carry; Price changes, never Patch update;
  `Week 4`, never Gameweek.
- No emoji, save the birthday cake (spec/13).
- The LCK's own words for its things: series, POG, Week 3. A series' length is written out (`Best of 3`).

## Never

1. Hangul in the interface (Craig, 23 Dec 2026). The shirts' printed words are artwork and stay, and
   so does the one sign-up cheer.
2. Sponsors or ads (Craig, 23 Dec 2026).
3. A line saying what Flol is (Craig, 23 Dec 2026), but on a visitor's first page: the landing page and the
   home page at bare flol.gg ([home-page/](approved/home-page/README.md); Craig, 31 Dec 2026).
4. A lit panel or a truck for a cheer or a jeer (Craig, 23 Dec 2026). On Following each has a small tile, a thumb and its
   word on green or red, with the line beside it ([following/](approved/following/README.md); Craig, 1 Jan 2027).
5. A name or label set vertically or rotated (Craig, 23 Dec 2026).
6. A map of the Rift redrawn, restyled or stretched, or a square stage behind it. Pick Team and Points
   have a Rift view, first of their two (Craig, 24 and 25 Dec 2026), from the one drawing
   (`approved/pick-team/map.js`) and laid out the same (Craig, 26 Dec 2026); Transfers has none.
7. An invented prop: every part is one of the parts above or comes from the page's approved picture.
8. A row of stat tiles, or a card round every section.
9. Pills, rounded corners, tinted badges, glow or soft shadows; a gradient anywhere but the LEC's
   ground.
10. Keys and legends: the heads and marks carry it.
11. A landing page's furniture: a hero band, a centred marketing line, space used as decoration.
12. Two names, two sizes or two styles for one thing.
13. A second filled key on a screen, but on the home page at bare flol.gg, where two equal regions have one
    each, the two sign-in keys, each in its provider's colour (Craig, 31 Dec 2026), and a buff's Play (rule 1).

## The phone

Every page is drawn at 390 in both regions.

- The pages are one row at the top, 44 high: Home, Pick Team, Transfers, Points, then **More ▾**
  (Craig, 25 Dec 2026). Nothing slides. More opens a list on the band colour, over the page, a row
  48 high each: Leagues, Stats, the league's page as `LCK` or `LEC`, Live, Rules, and Admin for an
  admin. More has the underline while you are on one of its pages, and that page's row is bold. It
  is drawn once, in `approved/menu.js`; `pick-team/390-more.png` shows it open. Signed out, the
  few pages there are stay in one row with no More.
- Keys and rows you press are 44 high. A foot bar is one row.
- Long lists become rows, never a table squeezed down.
- The top bar is two rows of 44, the logo's and the pages', with nothing between them (Craig, 28 Dec 2026: on
  an iPhone 16 the tops were "way too big on all pages"; the pictures' 68 high logo row is gone).
- The head figure keeps the width and the backdrop; it is never shrunk to a stub. It is 40 at its biggest:
  Home's countdown, Points' total, your rank on Leagues, Stats' countdown (52 and more in the pictures). A
  page's name, and your team's on Home, is 22.
- A whole-screen sheet pins its top row (name, Close).
- No layout may need a name set vertically: one that does is the wrong layout (Craig, 23 Dec 2026).

## Accessibility

- Text 4.5:1 against its ground, large text and marks 3:1, in both regions. The values in this file
  are the pictures', measured as they went into `src/theme/` (24 Dec 2026); `theme.test.ts` holds
  each pair. Two fell short and were changed: the LEC's quiet words, #1F3A6E in the pictures, read
  at 3.3:1 on the ground's blue end, so they are #13224F, the player card's own secondary navy
  (4.6:1); and the LEC's strip, navy at 17% in the pictures, where ink read at 4.1:1, is at 11%
  (4.6:1), and words on a strip are always ink.
- Every target at least 24px on the desk, 44px on the phone.
- Focus always shows on anything you can press or type in.

## Decided

Craig's calls on this look, 23 Dec 2026, each in the sections above:

1. One design, two palettes: the regions differ in colour and in the backdrop behind the head figure.
2. The LEC is blue to teal with navy ink and orange, as its broadcast; not dark.
3. No hangul in the interface.
4. The truck and the lit panel are gone.
5. A rise is green and a fall is red, in both regions.
6. No line saying what Flol is. No sponsors or ads.
7. The region's badge sits in the switcher, not large on Home.
8. No name set vertically. (That a dated line carries no day was replaced on 31 Dec 2026: rule 8 above.)

Settled by his approval of the pictures, 24 Dec 2026 ("All pages are right"):

1. Yours is a left bar and a lifted row, or the lit chip; never a dot. (The chip went on 31 Dec 2026: rule 13.)
2. The phone's pages are one row at the top, not bottom tabs.
3. A league's top three keep their gold, silver and bronze tiles.
4. The LEC's act colour is orange, and since 30 Dec 2026 the LCK's is the same one: its pale peach was
   "light pink for save button? nah" (Craig). Pictures from before then show the peach.
5. The live mark is a dark chip.

Craig, 25 Dec 2026, after the page read as constant text: a section's head on a solid band and a group
on a strip, on every long page; Points' Rift view back; the week's series shut on a phone.

These end the following rules of the plate before this look: IBM Plex and its seven sizes; navy
with gold where you act, and the LEC's indigo; the blue title band and the panel; hangul beside a
title; rises red and falls blue; the yours dot and its gold; green and red fills on Transfers' buy
and sell; K/D/A as three marks; the Rift's tiles, bench bar and view toggle, save on Pick Team and Points;
the sponsor in the top bar; the LED panel as a picture; bottom tabs on a phone. The lines of `spec/` that said one of
these were changed to match on 24 Dec 2026; what is still open is in
[docs/to-grill.md](../to-grill.md).
