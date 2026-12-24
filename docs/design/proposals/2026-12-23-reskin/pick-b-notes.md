# Pick Team as a draft: notes

`pick-b.html` is the third Pick Team: no map, the squad drawn as a draft. `?r=lec` picks the LEC.
Shots are `shots/pick-b-{lck,lec}-{1440,390}.png`. The state is the brief's: Faker (the LEC's Caps)
tapped, no changes, no buff played. The brief's item 3 (the Rift) and its view switch are not drawn.

## Taken from each reference

- **The LCK's draft** (`lck-2026-finals-draft`): one dark bar of columns split by thin upright
  rules; a role icon over a name as the unit; a brighter centre block with a title at its head and
  a small line at its foot; waiting columns darker than the live one.
- **The LEC's draft** (`lec-2026-summer-draft`): tall portraits that fill the column edge to edge
  and are cut by it; a navy bar and a navy centre block on a bright page; small tiles under a
  strap over the bar's outer ends.
- **The game's champ select**: on a phone, your squad as a column of rows (picture, role, name);
  the one picking lit and the rest waiting; the confirm key under the middle.
- **Nothing else**: no artwork, logos, faces or words of Riot's, the LCK's or the LEC's, and no
  champion art. A slot's picture is the team's shirt on the team's colour.
- **From the look** (`pick-a.html`): grounds, both palettes by job, faces, top bar, the 3px rule
  under the head, square shapes, the brush stroke and the cells behind the countdown, the card,
  the series, the off Save team key, green for a rise and red for a fall.

## Decided here

- **The bar**: Top, Jungle, Mid, Bot, Support, the centre block, then Flex and Coach. The block is
  what sets the two apart.
- **A slot**: role icon and role on the team's colour, the shirt, then a dark plate with crest and
  team, name, opponents. The shirt is drawn wider than the slot, so the slot's edge cuts the
  sleeves, as a draft cuts its portraits. The artwork itself is untouched.
- **Names never shrink.** A slot is 115 wide at 1440, which holds BrokenBlade at the one name size
  (13px). Team sits over the name, not beside it, to make that fit.
- **The countdown is in the centre block**, stacked (`9h` over `45m`), under `Deadline` and over
  the time. It has left the head, which now holds the title and week only. On a phone it is back
  in the head, as the look has it.
- **Three states.** Tapped: lifted 14px, a pale frame, a pale role band and a pale plate. Can
  swap: full colour, a broken pale-and-dark frame and a swap mark on its corner. Waiting: the
  field darkened, the words a little quieter. The Not starting tag stays lit on a waiting slot.
- **The bench sits over the bar's left end**, as smaller slots of the same kind, each with its
  order (`1. Mid`). **The buffs fill the rest of that strip** as three tiles; their rules line up
  with the bar's.
- **Save team is under the middle of the bar**, No changes to its left and Reset to its right.
- **Phone**: the slots are rows (picture, role, team and name, opponents), Flex and Coach after a
  gap, then the bench rows, then the buffs, then the card. At 390 by 760 the whole squad and the
  bench show above the stuck save bar. The buffs moved under the bench to make that so; the brief
  had them on top.
- **Between the two drawn widths**: from 1020 to 1339 the card and series drop under the draft, so
  a slot keeps its width; under 1020 the page is the phone's. Neither is a designed width.
- No new words. `Can swap` is only the swap mark's label for a screen reader.

## Does it read as a draft?

At 1440, yes: the abutting tall columns, the role icon at the head of each, the names along the
foot, the centre block and the strip of small tiles over the ends are the broadcast's parts in the
broadcast's places. On a phone it reads as champ select's column, more by the lit row than by
anything else. What it lacks is the two mirrored sides: a squad is seven, so the bar is five and
two.

## Three weakest things

1. **The hole under the squad at 1440 is still there.** The draft and save bar end about 300px
   above the foot of the series. At 1200, where the card and series drop under, the bar runs the
   full width and the hole is gone; that may be the better page.
2. **The countdown lost its size and the head lost its weight.** It was the look's one huge
   figure at 58px; stacked in a 119px block it is 44px, and the block sits after the fifth slot,
   not in the middle. The head's right half is empty.
3. **The bench is over the starters and is not small.** A draft puts its bans there, but FPL
   puts the bench under. Its slots are 180px tall, so the buffs beside them have dead space to
   match. Also for Craig's eye: the cut sleeves, and a black team (G2) lit, which leans on the
   pale bands alone.
