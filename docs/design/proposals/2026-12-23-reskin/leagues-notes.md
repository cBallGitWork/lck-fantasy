# Leagues in the reskin's look: notes

`leagues.html` redraws `../../approved/leagues/1440.png` (a private league you made, open on its
Season table, your leagues beside it) in [look.md](look.md). `?r=lec` picks the LEC. A proposal,
not approved. At 1440 it is 1,010 high in both regions and both columns end at 881. At 390 it is
1,448. Shots: `shots/leagues-{lck,lec}-{1440,390}.png`.

## What the page holds, and where

| Part | 1440 | 390 |
|---|---|---|
| Top bar | Home's, Leagues on | Home's two nav rows |
| Head | `Leagues` left. Right, on the backdrop: the open league's name and your rank in it as the head figure, a plain number (`2`) | The backdrop runs the full width, 80 high; the figure is 60px |
| The open league | Main column: name, `LCK 2027 · from Week 1`, the code, Copy link, Admin; the filter (Season, the splits) as a filled segment; the table | Under your leagues: name, Copy link and Admin; under them the season line and the code; the segment 44 high |
| The table | Twelve ruled rows 46 high: rank (1 to 3 on gold, silver, bronze), move on its chip, the manager's flag, team then manager, Captain (bar, crest, code, name), Week 3, Total, the arrow | Rows 50 high, two lines: rank, team, Week 3, Total; under them the move, the manager's flag and name and the Captain (bar, code, name). The arrow ends each row |
| Your row | The lifted ground and a bar of full ink at its left (rule 13); the chase tag (`16 pts to 1st`) after your name | The same; the chase tag ends the second line |
| Your leagues | Side column: General (Overall with the tier crest and `Emerald I`, the country with its flag, the team with its crest), Private (no mark); each with what it is out of, your rank and its move. Rows 100 high. The open league is marked as your row is | First, one line a league, 44 high: mark, name, rank, move, the arrow |
| Create a league, Join a league | Under the list, both outlined | Under the list, both outlined, 44 high. Nothing is pinned |
| Riot's notice; Help, Privacy, Terms | Foot | Foot |

## Left out, and why

- The sponsor in the top bar, the sponsor box and `All sponsors are made up`: no sponsors.
- The hangul beside the title: no hangul.
- The blue title bands and the boxes round the table and the list: square, ruled, no cards.
- On the phone only: the Captain's crest (his bar and code stand alone at that size), what each
  league is out of, and the `Your leagues` head.

## Fix round two (fixes-2.md)

1. **Week 3.** The week column is Week 3 in both regions. Totals are three weeks' worth; your week
   is Home's (109 in the LCK, 96 in the LEC). Ranks, moves and the LCK's chase are unchanged.
2. **One set of managers.** Minji Park, Dan Okafor and Jae Kim (LCK) and Lena Brandt, Dan Okafor and
   Tomas Novak (LEC) now carry the team names, weeks and Captains that Following and the profile
   give them. The LEC's chase is `6 pts to 2nd` for it.
3. **No filled key.** Create and Join are both outlined under the list. The phone's foot bar is gone.
4. **The chase chip is off your row.** Undone in round four.
5. **Ranks are plain numbers** in the table and the list (the coordinator's change, kept).
6. **One crest box** (28px) in the Captain column, so every code starts on one line. A crest is
   26px; one on the pale disc is 22px.
7. **Private leagues have no mark.** Their names keep the same column as the others.
8. **Season and the splits are the filled segment** (Schedule's), not underlined words.
9. **The phone** is redrawn as the table above says, your row inside the first screen (844 high).
10. **The phone's head** keeps the backdrop's full width and a 60px figure (rule 20).
11. **The list's rows are one fixed height** (100) in both regions, not stretched (rule 18).

## Fix round four (fixes-4.md: the spec wins)

1. **The chase tag is back on your own row** (spec/08), as the look's filled chip. The head holds the
   league's name and your rank as a plain number (spec/12); the chase is no longer in the head.
2. **Under the league's name**: `LCK 2027 · from Week 1`, `LEC 2027 · from Week 1` (spec/08).
3. **Each manager's flag leads the Team · Manager cell** (spec/16), so the flags line up, from
   `../../approved/regions/flags.js`. Countries are the approved flags picture's; Lena Brandt is
   Germany (her profile's league) and Tomas Novak Czechia (made up).
4. **On the phone the code and Copy link are in the league's header** (approved README): name, Copy
   link and Admin on one line, the season line and the code under them. The header is 72 high.
5. **To make room**, the phone's table rows went from 54 to 50 and its group bars from 22 to 20, so
   your row still ends inside the first screen: 794 in the LCK, 844 in the LEC. The laptop step's
   columns are a little tighter so the chase tag clears the Captain.
6. The coordinator's foot links and two Week 3 scores (104, 91) are kept.

## Decided

1. **The head figure is your rank in the open league**, beside the league's name.
2. **The podium keeps its gold, silver and bronze** (Craig, 27 Nov), as flat chips with a dark figure.
3. **Your row and the open league are marked the same way.** In the LEC the ground is pale, not a
   dark plate.
4. **Copy link and Admin are Pick Team's quiet key.** The code is plain bold letters, no box.
5. **The tier crest has a dark keyline in the LEC**: Emerald's green sinks into the teal end.
6. **On the phone the open league has no arrow in the list**; every other league has one.
7. **A laptop step** (1280) is in the file and checked, not shot for the set.

## Could not square

- **The LCK's Captains and the roster file.** Their teams are the approved picture's and the other
  reskin pages' (Kiin and Canyon at GEN, Zeus at HLE, Aiming at DK, ucal at KRX).
  `data/lck/rosters-2027.json` has Kiin and Canyon at HLE, Zeus at T1, and no Aiming or ucal. The
  LEC's all match its file.
- **The filter's names.** The made-up season is the LCK Cup and LEC Winter; the filter still reads
  Season, Split 1, Split 2 (LCK) and Season, Winter, Spring, Summer (LEC), as fixes-2.md names it.
- **Which table opens.** spec/08 says Leagues in the top bar opens Overall. The state asked for is
  the main picture's, a private league opened from the list.
- **Week 3 on Following and the profile** reads Not final; here it is final, as fixes-2.md says.

## Three weakest things

1. **The list's rows are roomy at 1440**: 100 high for two lines, so the side column ends level
   with the table. A natural row is about 72, which would end the list 140 short.
2. **Private leagues look bare beside the marked ones**: a name with an empty slot before it.
3. **The LEC phone's first screen is tight**: your row, third, ends exactly at the fold (844).
