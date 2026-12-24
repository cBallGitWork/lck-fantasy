# Home after the fix round: notes

`home.html` is `final-2.html` with the fixes [fixes.md](fixes.md) lists and nothing else.
1,728 high at 1440 in both regions; the three columns all end at 1,603. On a phone 3,373 (LCK) and
3,279 (LEC). Shots: `shots/home-lck-1440.png`, `home-lec-1440.png`, `home-lck-390.png`,
`home-lec-390.png`, and `home-lck-390-first-screen.png` (390 by 844, the foot bar pinned).

## Each fix and where it is

| Fix | Where |
|---|---|
| Next deadlines as three thin rows, date and time, no day (`Week 5` … `14 Apr 7:45am`) | Head, left, under Overall, where All managers was. Same height, so it still ends level with the warning. On a phone: its own strip after the bench |
| Next deadlines strip gone from the foot | Under the columns there is now only Riot's notice |
| Rank as an ordinal (`48,211th`, `12,877th`) | The Overall line |
| Ranks as ordinals (`1,402nd`, `3,118th`, `2nd`, `14th`) | Leagues |
| The Flex column's yellow frame gone, and the faint tint that went with it | Lineup, sixth slot |
| Not starting strip: dark plate, yellow words and triangle | The foot of the Flex tile; on a phone the tag at the end of his role line |
| Warning bar: dark, yellow triangle, yellow `Not starting` and day, a dark line between the triangle's box and the shirt's | Head, right, under Free transfers |
| Opponent crests 24px (22px on a phone, was 18) | Under each starter |
| A pale disc behind DK, KC and MKOI's crests | Everywhere a crest is drawn: opponent lines, series list, Following |
| G2's black shirt has a pale edge on its black tile, pick-final's way (2px; 1px on the phone's small tile) | Lineup, Mid and Support in the LEC |
| Role icons in full ink, all three tones, 26px over a starter, 22px on the bench and in the series list | Lineup, bench, series list |
| The Jungle mark as heavy as the rest | The same three places |
| Week 3 holds the total, Final, Average, Highest and the Points link only | Lower left, top |
| All managers: `Week 3` over Star and Flop, `Week 4 so far` over Most captained, Most bought, Most sold; five rows of one size | Lower left, under Week 3; last on a phone |
| The Yours key gone; the filled time kept | Series list head |
| Your starters' role icons at 22px beside their team; the Captain's C (18px) and the warning (19px) stand beside the icon on its outer side, never on it | Series list at 1440 |
| No role marks | Series list on a phone |
| The points on the series' own line (`GEN v KT 20 pts`), crests 24px | Following |
| Nav rows 44 high | Phone, top |

Kept as reviewed: the countdown and its backdrop, the two keys, Free transfers, the lineup strip with
each starter's days, the bench row, the three columns, the phone's foot bar.

## Small calls made to fit the fixes

1. **`pts` after Following's figure.** `GEN v KT 20` alone can read as a score.
2. **The middle column is 524 wide, was 492.** Two 22px icons and a C beside one team need 69px; the
   old column gave 60. The side columns are 16px narrower each.
3. **Week 3's block is 140 high, was 160, and Average and Highest are 15px, was 16.** The total is
   the same size. This keeps the page under 1,750 with five rows under it.
4. **Star and Flop have no shirt tile.** An ordinary row has a mark, not a shirt; the three Mosts
   never had one.
5. **Columns end level by stretching rows.** The left column sets the height; series, Leagues and
   Following rows share what is over. The LEC has eight series to the LCK's ten, so its series rows
   are 71 high against 57.
6. **Whoever carries a C or a warning stands outermost in the series list**, so the mark is never
   between two icons.
7. **On a phone Next deadlines is one strip of three cells after the bench, before Week 3** (the
   lead's second fix). Under the warning it pushed the lineup to 587 and only one and a half
   starters showed. Now the lineup starts at 498 and three starters show above the foot bar, the
   third ending 1px above it; the lineup's head on a phone is 10px tighter to make that so. 1440 is
   unchanged, so the phone parts from the spec's "with the deadline".

## Could not do, or did another way

- **The Jungle mark.** Size and full ink alone left it thin, so its blades carry a 1-unit outline of
  the same ink. The artwork is heavier, not redrawn. If role icons must stay untouched, it will read
  paler again; that is Craig's call.
- **The dark line in the LEC's warning bar.** The bar and the line are both navy there, so no line
  shows. The triangle's box is dark, so yellow no longer meets NAVI's yellow tile.
- **Which crests sink** is a short list in the page (DK, KC, MKOI). The build needs it held with
  each team, per region.
- **A third starter from one team** (knockout weeks) still has no room in the series list. Not asked
  for in this round.
- The day is off the dated lines, so the spec's example (`Wed 14 Apr 7:45am`) is owed a change.

## Three weakest things

1. **The phone's Next deadlines sit after the bench**, away from the deadline, and the third
   starter clears the foot bar by 1px on an 844 screen: a shorter phone shows two and a part.
2. **The lower left is drier.** With the two big shirts gone it is ten lines of text, five small
   marks and the team bars. The LEC's series rows beside it are loose at 71 high.
3. **The discs make three crests louder than the rest.** MKOI's white disc shows four times in the
   LEC's lineup strip, and the Jungle mark is now a touched piece of fixed artwork.
