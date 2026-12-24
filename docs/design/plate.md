# Plate: the design standard

**Contents:** [The look](#the-look) · [Frame](#frame) · [Type](#type) · [Colour](#colour) · [Parts](#parts) ·
[Rules](#rules) · [States](#states) · [Words](#words) · [Never](#never) · [The phone](#the-phone) ·
[Accessibility](#accessibility) ·
[What the site still draws with](#what-the-site-still-draws-with) · [Decided](#decided)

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

> One design in two palettes. The LCK: a violet-black ground, white ink, dawn peach only where you
> act. The LEC: a blue-to-teal ground, navy ink, orange only where you act. A wide display face for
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
- The page is 1440 at its widest. The top bar is 72 high with 48 each side; on a phone the sides are 16.
- The head: the page's name, or your team's name, at the left; the head figure on its backdrop at the
  right. On a phone the head figure keeps the width and the backdrop.
- Under the head, sections: a section head in display capitals with its link, then ruled rows. No box
  round a section. Sections end level across columns, with no dead stretch under one.
- The thing you act on is in the first screen: above 900 at 1440, in the first 844 on a phone.
- The foot is Riot's notice with Help, Privacy and Terms at its right, on every page.
- Gaps follow the reference pages. No scale is set yet: one is set when the look's values are
  written into `src/theme/`.

## Type

- Two families. Unbounded, the wide display face: a page's head figure, its title, section heads, a
  big total and player names. Pretendard for everything else.
- Section heads are display capitals (16, weight 900). Labels are small capitals (13, weight 800),
  never letter-spaced: the design check fails capitals with tracking. Body is 16, weight 500. Figures
  are tabular.
- Nothing under 12. A player's name is one size within a set, never shrunk to fit: the layout gives
  it room.
- The pages use more sizes than a scale should hold. The sizes are tightened to a few, each with one
  job, when the values go into `src/theme/`; until then the reference pages' sizes stand.

## Colour

Colours are named by their job, one set a region. The names below are the jobs; each gets its CSS name
when the look is built into `src/theme/`, and nothing outside `src/theme/` holds a colour (Craig,
16 Nov 2026). Until then the site draws with Arena's values, kept under
[What the site still draws with](#what-the-site-still-draws-with).

| Job | LCK | LEC | Use |
|---|---|---|---|
| `ground` | #1B1730 | #4F8BF0 to #35E0C4, left to right | the page |
| `ink` | #FFFFFF | #0B1238 | words and figures, rules that carry weight, the chosen tab |
| `quiet` | #DEE1F3 | #1F3A6E | secondary words, a role icon's quieter parts |
| `bar` | ink at 10% | ink at 10% | the quiet tint: a row's ground, the phone's nav rows, small tiles and keys |
| `rule` | pale sky at 28% | navy at 30% | thin rules |
| `act` | #FFA584 | #FF5A1F | where you act: the one filled key, the rule under a link |
| `act-ink` | #1B1730 | #0B1238 | the words on the filled key |
| `plate` | #353058 | #0B1238 | the dark plate: the warning's bar, a tile's strip |
| `chip` | #0E0B1D | #FFFFFF | the flat chip under a rise or a fall |
| `up`, `down` | #3DD68C, #FF5C61 | #08733A, #C2182B | a rise and a fall, with ▲ or ▼ |
| `star` | #FFD24A | #8A5F00 | Star's star |
| `lit`, `lit-ink` | #5145C8, #FFFFFF | #0B1238, #FFFFFF | yours inside a line: the lit chip, the lit time of a series you have players in |
| `captain` | #F2C230 | #F2C230 | the Captain's C, its letter #1B1730 |
| `warn` | #FFE14D | #FFE14D | the warning's words and triangle, always on the dark plate |
| `disc` | #FFFFFF | #FFFFFF | the pale disc behind a crest that would sink into its ground |

- The act colour is spent only where you act. A page has one filled key.
- Green and red are a rise and a fall and nothing else, in both regions, always on the flat chip so
  they keep their contrast (Craig, 23 Dec 2026). Add, remove, sell and the bank are ink.
- In the LEC, white is the ground of a rise or fall chip and nothing else.
- Yellow is the warning's and gold the Captain's. The warning is dark with yellow words, never a
  yellow block: yellow is two LEC teams' colour.
- A team's colour is used at full strength, never as a wash: a shirt's tile and a player's bar.
- A league table's ranks 1 to 3 sit on gold, silver and bronze tiles (Craig, 27 Nov 2026; kept).
- Overall's tier mark is Flol's winged crest in its tier's colour, its name always beside it
  ([approved/tier-crests/](approved/tier-crests/README.md)); the tier colours are unchanged.
- Never colour alone: a rise also has ▲, a fall ▼, live a dot and the word, the warning its triangle.

## Parts

Each part is drawn one way on every screen. A part not listed here comes from the page's own
approved picture.

From Home ([approved/home/](approved/home/README.md)):

- **Top bar:** the Flol wordmark; the eight pages (Home, Pick Team, Transfers, Points, Leagues,
  Stats, Schedule, Live), the one you are on bold with an ink underline; the LCK / LEC switcher with
  its badges; the account menu.
- **Head:** a name at the left, the head figure on its backdrop at the right.
- **Keys:** the filled key and the outlined key. An off key is grey: quiet words, a quiet line.
- **A link:** bold, with a rule in the act colour under it, ending `›`. Data never has either.
- **A move chip:** ▲ or ▼ and the figure, green or red, on the flat chip.
- **The warning bar:** the dark plate, a yellow triangle and yellow words (`Not starting`).
- **The starter slot:** role icon and role; the shirt on a tile of its team's colour, with a pale
  edge; the team's bar, code and the name; a line for each series with its day. The Captain's C is
  round and gold.
- **The bench row.**
- **A section head** with its link, and **a ruled list row**.
- **A row with a big figure.**
- **The series list,** mirrored about its time.
- **The Overall line,** with the tier crest.
- **The foot:** Riot's notice and the three links. On a phone, the foot bar.

From Pick Team ([approved/pick-team/](approved/pick-team/README.md)):

- **The starter slot with Form and price;** its tapped, can-swap and lowered states; the swap mark.
- **The player card:** headline, price and move, the stat rows with rank, the last three series, the
  Captain state, Full card.
- **A buff row** with its Play key.
- **The save bar:** the count of changes, Save team, Reset, pinned to the window's foot.
- **The phone's short player rows** and its one-row foot bar.

Artwork that is fixed and never redrawn: team crests and shirts
([approved/crests/](approved/crests/README.md), [approved/shirts/](approved/shirts/README.md), the
LEC's in [approved/lec-crests/](approved/lec-crests/README.md) and
[approved/lec-shirts/](approved/lec-shirts/README.md)), the role icons, the tier crest, the region
badges and the flags ([approved/regions/](approved/regions/README.md)), a fact's mark (Star, Flop,
Killer, Most captained, Most bought, Most sold) and a scoring line's mark on Series.

## Rules

The numbers are the ones the pages' notes cite.

1. A page's one filled key is the thing you came to do. Everything else is outlined or a link.
2. An off key is grey: quiet words, a quiet line, no accent.
3. A frame means tapped or can-act-with, nothing else. After a tap, everything ruled out is lowered,
   without a shirt turning muddy.
4. A player is written team then name (T1 Faker), with his team's bar; never bare.
5. A crest is 22px or more, or it is not drawn and the bold code stands alone. A crest that sinks into
   its ground gets a pale disc or keyline.
6. A role icon is 20px or more in full ink.
7. A shirt on a tile of its own colour has a pale edge.
8. A league rank is a plain number in every list and table (2; 1,402; 48,211), as spec/12 (Craig, 17
   Nov 2026). An ordinal is only for a rank said on its own (a head figure, 16 pts to 1st, a player's
   2nd among 10 mids). A time is a day and a time (Wed 7:45am); a dated line is a date and a time, no
   day (14 Apr 7:45am). No time zone is shown.
9. Square corners, thin rules, no card round every section. Sections end level across columns; no dead
   stretch under a column.
10. The page fits its job in the first screen: at 1440 the thing you act on is above 900px; on a phone
    the first 844px holds it.
11. Phone: nav rows and keys 44 high; a foot bar is one row; long lists become rows, never a table
    squeezed down.
12. Labels and data only. A screen never explains itself.
13. Yours is marked one way. A whole row that is yours (your row in a league table, your player in a
    stats table) has the left bar and the lifted ground of Leagues' own row. Your player inside a line
    (a series row, an events row) is the lit chip of Series. A series you have players in has its time
    lit, with their role icons beside the team, as Home. No dot, no other mark.
14. Final and Not final are one chip: filled, set by the figure it speaks for, as Home's Final.
15. Kills, deaths and assists are written 3/0/2 under the heads K D A; never three small pictures. A
    stat has one name on every page: Gold lead at 15, Solo kills, First blood, Deathless, Quadra+
    (Quadras and Pentas as two events on Series), Steals. A player's games are written in game order
    (G1 4 · G2 6). A Captain's sum is written once by his total (12 × 1.5).
16. A manager is named team name first, in bold, then the person's name quiet, as FPL and Leagues.
17. A page's tabs are display capitals with an underline (Schedule's Fixtures row). A filter is a
    filled segment (Schedule's Groups row). Arrows that step a week are a pair of quiet outlined keys;
    a frame is never used to say which way is open.
18. A part is the same size in both regions: a row's height never stretches to fill a column.
19. The live mark is a dark chip with a dot and the word Live in ink, once in the head; it is not the
    act colour.
20. On a phone the head figure keeps the width and the backdrop, as Home's phone head; it is never
    shrunk to a stub.
21. One made-up season on every page: Week 3 is final and Week 4's deadline is next, on the dates and
    series of Schedule's Week 4; a player's price, Form, owned and season total are the same wherever
    he is shown.
22. Green and red are a rise and a fall and nothing else. Add, remove, sell and the bank are ink: an
    ink `+` or `×` on the quiet key. In a list of players to pick no row is greyed or lowered: a pick
    Flol refuses says why in a short line at the top of the list (spec/12, Craig, 26 Nov 2026).
23. A frame means tapped and nothing else is framed: not a counted game, not a locked choice, not an
    add key.
24. In the LEC, white is the ground of a rise or fall chip and nothing else; small tiles, squares and
    keys sit on the quiet tint.
25. A series result is plain words in ink (`W 2–1`), with no chip.
26. One list to pick players from, on Transfers and the front door: in the right column at 1440, on
    the role of the slot in play; filter in words; the team's code at the name's size; both of the
    week's series; remove under the shirt, never on its corner.
27. One played week, on Points and a manager's profile: points in display type under the name, the
    head figure bare with Average and Highest beside it, uncounted figures quiet. Points' tile shows
    the total alone (spec/12, Craig, 27 Nov 2026); the profile keeps each series under the name, as
    its approved picture.
28. The foot is Riot's notice with Help, Privacy, Terms at its right, on every page. A whole-screen
    sheet on a phone pins its top row (name, Close). The save bar is Pick Team's. A row of your
    leagues is 58 high.

## States

Carried from the plate before this look; the pictures of 24 Dec do not draw them, so each is drawn
in this look's parts when it is built.

- **Hover:** a row takes the quiet tint; a link or key its underline or edge.
- **Focus:** a 2px ring, always shown, in a colour that reaches 3:1 on both grounds.
- **Disabled:** rule 2's off key, with the reason beside it (`No changes`).
- **Loading:** the layout drawn with quiet bars where figures go; no spinners.
- **Empty:** a title and at most one short line (`No moves yet`).
- **Error:** a title and one line, and `Try again ›` where trying again can help. Every error
  carries a warning triangle, so colour is never its only sign (Craig, 28 Nov 2026).
- **Motion:** 150 to 250ms, ease-out; a changed live figure fades in. With reduced motion, nothing
  moves.
- **Modal** (a card, a sheet): a dimmed page behind, a close key top right, Esc closes, focus stays
  inside. On a phone a whole-screen sheet pins its top row (name, Close).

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
3. A line saying what Flol is (Craig, 23 Dec 2026).
4. A lit panel or a truck: cheers and jeers are plain rows (Craig, 23 Dec 2026).
5. A name or label set vertically or rotated (Craig, 23 Dec 2026).
6. A map of the Rift redrawn or restyled. No picture in this look draws the Rift; whether a Rift view
   returns is not decided.
7. An invented prop: every part is one of the parts above or comes from the page's approved picture.
8. A row of stat tiles, or a card round every section.
9. Pills, rounded corners, tinted badges, glow or soft shadows; a gradient anywhere but the LEC's
   ground.
10. Keys and legends: the heads and marks carry it.
11. A landing page's furniture: a hero band, a centred marketing line, space used as decoration.
12. Two names, two sizes or two styles for one thing.
13. A second filled key on a screen.

## The phone

Every page is drawn at 390 in both regions.

- All eight pages show at the top, as two rows of four, 44 high; nothing slides.
- Keys and rows you press are 44 high. A foot bar is one row.
- Long lists become rows, never a table squeezed down.
- The head figure keeps the width and the backdrop; it is never shrunk to a stub.
- A whole-screen sheet pins its top row (name, Close).
- No layout may need a name set vertically: one that does is the wrong layout (Craig, 23 Dec 2026).

## Accessibility

- Text 4.5:1 against its ground, large text and marks 3:1, in both regions. The values in this file
  are the pictures'; each pair is measured when it goes into `src/theme/`, and one that falls short
  is changed there and here.
- Every target at least 24px on the desk, 44px on the phone.
- Focus always shows.

## What the site still draws with

The site as built is Arena's until this look is built. These are the values `src/theme/` and the tab
icon hold today, from the plate before this look (its full text is in this file's history). This
section goes when the look's values land in `src/theme/`; nothing new is drawn with it.

| Token | Value | Use |
|---|---|---|
| `--bg` | #0A1226 | the page |
| `--paper` | #111B36 | panels and tables; to be lifted so a panel reaches about 1.5–2:1 on `--bg` (1.09:1, measured 30 Nov 2026), drawn in the next `/design` round (Craig, 30 Nov 2026, "Yes to all") |
| `--line` | #22305A | table rules, a panel's edge; to be lifted so a rule reaches about 1.5–2:1 on `--paper` (1.33:1, measured 30 Nov 2026), drawn in the next `/design` round (Craig, 30 Nov 2026, "Yes to all") |
| `--fill` | #18244A | a selected row, a toggle's ground; a selected row must reach 3:1 against its panel (WCAG 1.4.11) (Craig, 30 Nov 2026, "Yes to all") |
| `--band` | #050A18 | the darkest ground: the top bar |
| `--text` | #EEF1F8 | words and figures; section rules, the selected thing, every emphasis |
| `--mid` | #9AA6C8 | secondary text (7.0:1 on `--paper`, 6.2:1 on `--fill`) |
| `--soft` | #4A5884 | never text; dashed outlines and placeholders only |
| `--ink` | #E0B04A | gold, the one accent: the one main action's fill, the Captain's C, a buff's icon, the wordmark |
| `--on-ink` | #0A1226 | the words on a filled `--ink` ground |
| `--banner` | #F0D58C | the hangul on your team's banner, and the yours state: your players and your own row (Craig, 30 Nov 2026, "Yes to all") |
| `--banner-rule` | #785A28 | the banner's rule under that hangul |
| `--rise` | #FF6B78 | a price rise, Korean red lightened for navy |
| `--fall` | #6EA2FF | a price fall, Korean blue lightened for navy |
| `--up`, `--down` | #4CD98A, #FF6B78 | a rank's move in a league: up green, down red, with its ▲ or ▼ (Craig, 24 Nov 2026) |
| `--over` | #FF6B78 | the bank below zero, over the budget, with its − (Craig, 16 Nov 2026) |
| `--head-band` | #1D46A8 | the title band of each page's one main panel, a brighter LCK blue (Craig, 26 Nov 2026; one panel a page, Craig, 30 Nov 2026, "Yes to all") |
| `--add` | #4CD98A | what a transfer adds: the bank chip, `+` to buy (Craig, 26 Nov 2026) |
| `--tier-iron`, `--tier-bronze`, `--tier-silver`, `--tier-gold`, `--tier-platinum`, `--tier-emerald`, `--tier-diamond`, `--tier-master`, `--tier-grandmaster`, `--tier-challenger` | #948D86, #B0733F, #A9B6C6, #E3B552, #3FB0A6, #2FBF74, #6F94FF, #B46AE6, #F0606B, #5CCFF2 | a tier's crest and its share bar (Craig, 28 Nov 2026) |
| `--signal` | #2BC4B5 | the second accent, teal, sparingly: the live dot, the focus ring |
| `--stage` | #000508 | Live's dark stage |
| `--stage-text` | #9AA6C8 | grey text on the stage |
| `--dim` | rgba(10, 18, 38, 0.72) | the page behind a modal |
| `--map-ground`, `--map-river`, `--map-lane`, `--map-base`, `--map-tower` | #0B1A2C, #0D2B3E, #1A2C42, #22374F, #5B5A56 | the Rift map's ground, river, lanes, bases and towers |
| `--tile-card`, `--tile-plate`, `--on-tile-plate` | rgba(240, 230, 210, 0.12), #FFFFFF, #010A13 | a Rift tile's card, its white name plate and the words on it (Craig, 16 Nov 2026); the card becomes the team's colour (Craig, 30 Nov 2026, "Yes to all") |

- In the LEC the same tokens take the LEC's values (Craig, 29 Nov 2026; `approved/regions/lec.css`): `--bg` #0A0820,
  `--paper` #14112E, `--line` #2B2752, `--fill` #1E1A42, `--band` #050414, `--text` #F2F1F8, `--mid` #A7A4C8,
  `--soft` #55508A, `--ink` #FF5A1F (orange, with `--on-ink` #0A0820), `--head-band` #2FE0B5 with dark words
  (`--on-head-band` #0A0820) and `--signal` #2FE0B5. A token not listed keeps the LCK's value.

## Decided

Craig's calls on this look, 23 Dec 2026, each in the sections above:

1. One design, two palettes: the regions differ in colour and in the backdrop behind the head figure.
2. The LEC is blue to teal with navy ink and orange, as its broadcast; not dark.
3. No hangul in the interface.
4. The truck and the lit panel are gone.
5. A rise is green and a fall is red, in both regions.
6. No line saying what Flol is. No sponsors or ads.
7. The region's badge sits in the switcher, not large on Home.
8. No name set vertically. A dated line carries no day.

Settled by his approval of the pictures, 24 Dec 2026 ("All pages are right"):

1. Yours is a left bar and a lifted row, or the lit chip; never a dot.
2. The phone's pages are two rows at the top, not bottom tabs.
3. A league's top three keep their gold, silver and bronze tiles.
4. The LEC's act colour is orange.
5. The live mark is a dark chip.

These end the following rules of the plate before this look: IBM Plex and its seven sizes; navy
with gold where you act, and the LEC's indigo; the blue title band and the panel; hangul beside a
title; rises red and falls blue; the yours dot and its gold; green and red fills on Transfers' buy
and sell; K/D/A as three marks; the Rift's tiles, bench bar and view toggle; the sponsor in the top
bar; the LED panel as a picture; bottom tabs on a phone. The lines of `spec/` that said one of
these were changed to match on 24 Dec 2026; what is still open is in
[docs/to-grill.md](../to-grill.md).
