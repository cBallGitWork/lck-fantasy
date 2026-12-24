# A. Countdown: notes

## Three rough layouts at 1440

1. **Scene, strip, list.** Scene 440 (name and tier left, countdown right). Draft strip of seven
   columns and two bench columns. Series as one centred list of ten mirrored rows. Then two bands:
   last week with leagues, following with all managers.
2. **Scene, strip, week board.** The same scene, with the next three deadlines along its foot where
   the broadcast puts its partners. Draft strip full width. Series as a board of day columns (Wed to
   Sun), each holding its series mirrored about the time. Then two open bands: last week as one line
   of figures and shirts beside leagues; the LED panel and following beside all managers, drawn as
   three shirts.
3. **Scene with the strip inside it.** Countdown centred and alone, name and tier in the top corners,
   the draft strip as the scene's lower third. Series and the four small sections in one band of
   five narrow columns.

## Picked: 2

Furthest from today's Home: no list of series rows, no stacked column of anything, and every small
section is a line of figures or shirts, where today each is a box of rows. (3 squeezes five sections
into today's row lists; 1 keeps today's ten-row series list.)

## What each part is

- Scene: name (Unbounded 900), hangul (Gasoek One), tier crest, rank and move, the one line. Right:
  the countdown at 168px, small capitals under it, the see-through bar with Pick Team (filled) and
  Transfers and free transfers, the warning under it. Foot of the scene: the next three deadlines.
- LCK ground: brush strokes built from overlapping tapering bristles, inline SVG, indigo and peach.
- Lineup: seven upright columns, role icon over a 150px shirt over team and name; the Captain's
  column carries the bar's fill; bench as two dimmer, narrower columns after a gap.
- 390: its own layout. Nav in two rows of four, countdown at 92px, lineup as rows with the shirt at
  the left, series as full-width mirrored rows under each day, bands stacked.

## Shooting

Headless Chrome on a Mac will not lay a page out narrower than 500, so the 390 shots are taken of
`a.html` inside a 390-wide frame (a throwaway wrapper page outside the repo). Measured in that frame,
the page is 390 wide with no sideways scroll; at 1440 it is 1440 wide.

## Round two, after the market research

Read: `docs/research/fantasy-team-pages-look.md`, `lck-visual-research.md`, the two brand notes, and
who the audience is. Changed against it:

- LCK ground calmed: three slow strokes in the scene (two violet-blue, one peach), only behind big
  type. Palette moved near the LCK's own: violet-black, pale sky for quiet ink, peach, violet-blue.
- Hangul at contrasting scale: the hangul name at 112px in peach, the Latin name at 30px over it.
- LEC: Pick Team is orange with navy ink; the scene's left carries an angled grid of filled cells.
- Lineup columns are token plus two-line plate: the shirt on a solid field of its team's colour with
  the team code in the field, then the name, then the opponents. A dark line keeps a shirt apart
  from a field of its own colour.
- Last week: the total flanked by Average and Highest as one group; Star and Flop beside it on
  team-colour fields. All managers the same, with the motif behind the tokens.
- Series: codes 16px, crests 34px, times 15px.
- Following: the LED panel and its line are out (Craig); three taller rows fill the column.

## Round three (Craig, 23 Dec 2026)

- LEC on a dark ground, as its broadcast: navy-black, cyan for heads, marks, the selected state and
  the Captain's column, orange for Pick Team alone. Countdown tried in cyan and in white; white kept,
  so cyan stays a quiet second colour. G2's field is white, so its black shirt shows.
- All hangul out of the interface, in the LCK too (name, tier, roles); the shirts keep theirs. The
  LCK name is the Latin name again at 68px, with no band behind it. Scene strokes: one violet-blue
  behind the countdown, one peach.

## Round four (Craig, 23 Dec 2026)

- The dark LEC is out: Craig found the earlier one closer to the broadcast. The LEC is back on its
  round-two values (blue-to-mint ground, navy ink, angled grid of filled cells, orange Pick Team).
  Hangul and the LED panel stay out; the LCK is untouched.

## Round five: one design, two palettes (reviewers and Craig, 23 Dec 2026)

This section replaces what earlier sections say about the same parts.

- **One design.** Every part sits in the same place at the same size in both regions. A region changes its colour values and the one backdrop.
- **Backdrop.** Only behind the countdown, in one box of the same size in both regions: two brush strokes in the LCK, slanted cells in the LEC. None behind the lineup, All managers or the foot. Cut back so it stops short of the name.
- **Head.** The region's own Flol badge, whole, 220px (124 on the phone), at the left; the team name (42px) and tier beside it; countdown and keys right. No team crest, no slab of team colour. The line saying what Flol is has gone.
- **Switcher.** Each key carries its region's 24px badge.
- **Keys.** Pick Team is the only filled block of the act colour in the head. In the LCK the peach is stronger (#FFA584) and no stroke is peach; the violet stroke is held back to 62%. Free transfers is a plain label and figure beside the keys.
- **Not starting.** Its own row under the keys: a warning sign on an ink square, then team, name, the news and the day, 18px on a ground.
- **Arrows.** A rise is green and a fall is red in both regions.
- **Links.** Points, All leagues, Following and Cheer / Jeer carry a 2px rule in the act colour and an arrow. Data has neither.
- **Faces.** The wide face does four jobs: the countdown, section heads, player names, last week's total. Team codes, ranks, figures, days, times and labels are in the body face.
- **Lineup.** Team then name on one line (G2 Caps), one size for all seven, set so MKOI BrokenBlade fits without shrinking. No tint on the Captain's column; the C sits inside his own tile. Bench at full strength on smaller tiles.
- **Order.** Head, lineup, Week 3 with Leagues, the week's series, Following with All managers.
- **All managers.** Three plain rows: small shirt on its team colour, label, team and name, figure. The dot has gone. The lineup's shirts are the biggest pictures on the page.
- **Phone.** Lineup rows 96 high, so seven starters fit one screen. Pick Team and Transfers are a bar fixed to the foot of the screen (drawn at the foot of the shot). The nav is one sliding row, cut mid-word at the edge. The team name stays on one line.
- **Fonts.** Cinzel and IBM Plex Sans are loaded only because the approved region badge is lettered in them.
