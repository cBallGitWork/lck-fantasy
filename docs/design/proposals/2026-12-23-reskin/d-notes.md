# D. Home end: notes

## Three rough layouts at 1440

1. **Field, then two towers.** Black ground. A 280 field of the favourite team's colour runs edge to
   edge: the manager's team name at 100px on the left, the tier in a black block under it, a black
   slanted slab at the right holding the crest, cropped top and bottom. Under it two 560 columns.
   Left: a white deadline block with the countdown at 128px, the warning, the lineup as seven 72px
   rows with a shirt in each, the bench. Right: last week as one 136px figure between Average and
   Highest, series by day, leagues, following. Pick Team and Transfers fill a bar fixed to the foot.
2. **Field with the deadline inside it.** The same field, 420 tall, with the countdown sitting in it
   beside the name. Under it the lineup runs the full 1152 as one row of seven shirts, then three
   columns of small blocks.
3. **Split screen.** The field is a 480 column fixed down the left side, full height, name stacked
   vertically; everything else scrolls in one 640 column on the right.

**Picked: 1.** Today's Home is a wide lineup strip of seven cards over a three-box grid and a 360
side column; 2 keeps that strip and grid, 3 keeps a side column, and 1 has neither.

## Calls made

Round two, after the research (`docs/research/fantasy-team-pages-look.md`, `lck-visual-research.md`,
`design-without-slop/brand_lck_brand.md` and `brand_lec_brand.md`).

- The home field's ink is white or black, whichever reads better on the team's colour: white on
  T1 red, black on FNC orange.
- The crest sits on a black slab, not on the field: T1's crest is red and would be lost on red.
  The slab's edge is angled in both regions.
- No hangul in the interface, in the LCK too (Craig, 23 Dec 2026): the tier sits straight under
  the name in both heads. The shirts keep the hangul printed on them.
- Every player is a token and a plate, as the official fantasy games draw him: his shirt on a
  solid field of his team's colour, the Captain's C on the token's corner, then role, name and
  opponents. The same token is used in the warning, the bench, Star and Flop, and All managers.
- A team whose colour is near black (G2) takes its second colour for the field, white
  (`data/lec/teams.json`, accent).
- One block a section, with 1px dividers inside. The bench is smaller and sits straight on the
  ground, a step down from the lineup.
- The deadline's brighter field is the region's act colour (gold, teal), and the warning sits
  inside it on black.
- Lineup rows are 114px, not looks.md's 72px, so the shirt can be 96px and the plate three lines.
- The LED panel is off Home (Craig, 23 Dec 2026): Following is its three rows and Following ›.
- The two columns end level: the slack is shared between the sections' gaps.
