# League player: Home (A) and Pick Team (B)

**Contents:** [A: Home](#a-home) · [B: Pick Team](#b-pick-team) · [Set questions](#set-questions) · [The owner's calls, in one place](#the-owners-calls-in-one-place)

Pictures opened: A-lck-1440, A-lec-1440, B-lck-1440, B-lec-1440. No phone pictures were given, so nothing here speaks for 390.
Read: panel-rules.md, my lens, brief.md. Not read, as task.md says: plate.md, SPEC.md's glossary.
Places are x,y in pixels on the 1440 picture. Sizes are judged at the drawn size; I did not enlarge anything.

---

## A: Home

**Verdict:** build after small fixes. The role row and the tier make it League in one look; the small marks in the series list do not yet do their job.

**Reads as League?** Yes, by structure: five roles in the game's order with icon and word, a tier written the game's way (Emerald I), and the team's own name. Nothing on the page is a game stat (no K/D/A, CS or gold), and the brief asks for none.

### Findings, worst first

1. **Must fix. The role marks in the series list are too small to read.** A-lck 560,1045 and 596,1045 (Top, Support by HLE); 560,1138 and 596,1138 (Jungle, Bot by GEN); 884,1463 and 920,1463; A-lec 884,1045, 597,1369, 884,1092. At about 16px Top and Bot are mirror twins with no word beside them, the Jungle mark all but vanishes, and the Captain's C sits on top of the Mid mark (560,1091). The tiny warning triangle on the Flex star (898,1035 lck; 898,1128 lec) cannot be read at all. Fix: draw them at the lineup header's size and weight (about 22px), always in role order, and drop the triangle or draw it at a size that reads.
2. **Should fix. The star means three things on one page (lck).** The LCK badge (68,117 and 1086,35), the Flex slot (1036,570; in the series list 884,1045 and 596,1370) and Star of the week (182,1219). In the series list a lone star could be the region. Fix: give Flex a mark that is not a star. (The client's any-role mark is not a star either: check this.)
3. **Should fix. The rank reads as points.** "Emerald I 48,211" at 465,225: a ranked player reads a number after a tier as LP. Leagues mixes bare numbers (1,402 at 1272,1056; 3,118 at 1275,1108) with ordinals (2nd at 1281,1160; 14th at 1278,1212). Fix: write rank one way everywhere, as a place (#48,211 or 48,211th).
4. **Should fix. The Jungle mark is too thin.** Lineup header 268,570; bench 662,927; and every series-list use in finding 1. It is the one role mark that fades on both grounds. Fix: a heavier stroke, to match Top, Mid and Bot.
5. **Should fix (lec). The warning is lost on a yellow team.** A-lec 1104,740: the yellow Not starting strip sits on NAVI's yellow tile inside a yellow outline, so nothing looks wrong with that player. Same in the warning bar, yellow chip beside NAVI's yellow shirt tile (797 to 850, 455). Fix: a warning colour or a dark strip that no team's tile can match.
6. **Owner's call. Bench players are not marked in the series list.** A-lck: KT holds Bdd and Cuzz, but KT's side of T1 v KT (830,1091) and DK v KT (830,1370) carries no mark, and T1 v KT's chip is filled only because of T1. Either mark the bench (dimmer) or say Yours means starters.
7. **Owner's call. I can't tell what the series under a followed manager is.** A-lck 1050,1374 ("GEN v KT" under Minji), 1050,1440, 1050,1506; same rows in lec. A prediction, their best series, their team's match? Nothing says, and Cheer / Jeer does not help a newcomer.
8. **Owner's call: check this. Two marks sit close to the client's own.** The winged Emerald crest (100,225) and the five role marks follow the game's shapes closely. The brief calls them fixed artwork, so this is only a check that they were drawn for this game.

**Three weakest, A-lck:** the series-list marks (1), the three stars (2), the unlabelled rank (3).
**Three weakest, A-lec:** the series-list marks (1), the yellow-on-yellow warning (5), G2's black shirt vanishing into its black tile (528,675 and 912,675).

### Three to keep

1. **The role row** (48 to 1392, 570): Top, Jungle, Mid, Bot, Support in the game's order, each with icon and word above the shirt. Job: a player finds his Mid in a second without knowing one pro.
2. **The tier line** (56 to 600, 225): crest, "Emerald I", rank, move. Job: a ranked player knows how well he is doing without learning what a fantasy rank means.
3. **Not starting, said twice** (warning bar 772 to 1392, 455; strip on the tile 1104,740): beside the deadline and on the player. Job: the one fix that must happen before the deadline cannot be missed (once finding 5 is fixed for lec).

### Brief check

- Missing: nothing I can find.
- Not asked for: "% owned" on Star and Flop (241,1297; 230,1433); the "Week 4 so far" and "Week 3" sub-labels; the Yours legend (865,998), which the marks need.
- Next deadlines sit at the foot (48 to 1392, 1584), a long way from the deadline block they belong to.

---

## B: Pick Team

**Verdict:** build after small fixes. Tapping and swapping read, but Save team looks live and a white team tile can pass for the tapped one.

**Reads as League?** Yes: roles in order across the tiles, the bench labelled by role ("1 · MID"), "Among 10 mids", Coach Diff. Again no game stat, and none is asked for.

### Findings, worst first

1. **Must fix. Save team does not read as switched off.** 382,1033 on both: full-strength bold words in a bright outline. On Home the same outlined shape is the live Transfers key (1257,335), so here it reads as a second-rank key you can press. Only "No changes" (120,1033) says otherwise. Fix: dim the words and outline as Reset is dimmed (918,1033).
2. **Must fix. The tapped tile can be matched by a team's own colour.** B-lck: Faker's tapped tile has a white header (372,225) and white foot (372,500); Siwoo's Flex tile is DK's white with a white header and a bright outline (777,235 to 777,345). Two lit tiles, one tapped. Fix: mark tapped with something no team colour or warning can copy: a thick outline in the key colour, or a tick.
3. **Should fix. Crests on the tiles are too small to tell apart.** About 13px above each name (y 440) and in the "v" lines (y 487, 505; bench y 848, 895, 912). Worst: lec KC, navy on the navy foot (490,440; 783,487; 917,505; 120,912); lck DK, black on slate (765,440; 640,487; 120,912; 248,912). The three-letter code is doing all the work. Fix: 18px or more with a light edge, or drop them from the "v" lines.
4. **Should fix. The Jungle mark is thin on the tiles.** 243,235 on both grounds (gold in lck, tan in lec) and on the bench (243,640). Same fix as A4.
5. **Should fix. The swap partner is marked by a thin line and a small chip.** Bench 1: white outline (47 to 180, 615 to 968) and the arrows chip (175,620). In lck both bench tiles are KT red, so that line is the only difference; on lec's bright ground the white line is weaker still. Fix: a bigger chip, or dim the bench tile that can't swap.
6. **Owner's call. The Coach has two marks.** A board in the starter tile (906,235) and a headset for Coach Diff (364,908). One of them should be the Coach everywhere; the headset is the one a viewer knows from draft.
7. **Owner's call. Prices are in real money's signs.** ₩11.8m (1191,284 lck), €11.6m (1189,284 lec) and every tile foot (y 541). The game's own money is gold; a real currency sign on a free game may read as cash. It is also a region difference that is not colour.
8. **Owner's call (taste). "v", not "vs".** Every opponent line (y 487, 505) and Home's too. The game and its broadcasts write "vs"; "v" is football's.

**Three weakest, B-lck:** Save team (1), the white Flex tile against the tapped tile (2), crests on the tiles (3).
**Three weakest, B-lec:** Save team (1), crests on the navy feet (3), the black G2 shirts on black tiles (372,345; 631,345; panel 1089,247), where only a thin white line shows the shirt.

### Three to keep

1. **Bench tiles labelled by order and role** ("1 · MID" 112,670; "2 · JUNGLE" 243,670). Job: a League player sees at once why Bdd, not Cuzz, is the swap for a Mid.
2. **"Among 10 mids"** with a place beside each figure (1342,330; 1377,368 to 460). Job: compares a player with his own role, which is how a League player judges anyone.
3. **The deadline kept in the corner** (1037 to 1392, 125). Job: the manager sees how long is left while he picks, without going back to Home.

### Brief check

- Missing: nothing. How bench order is changed is not drawn in this state: can't judge.
- Not asked for: the Week 4 series list (1037 to 1392, 663 on); the player panel's Owned, Season, Last 3 series and Full card. All useful here; the buffs say nothing of what they do, which the no-sentences rule allows.

---

## Set questions

5. **Which series are yours: yes at a glance**, from the filled time chips. **Which player: no.** The role marks are too small, Top and Bot are twins, Jungle fades, Flex is a bare star and the bench is not marked (A1, A2, A4, A6). Fix: role marks at header size and weight, in role order, on their team's side.
6. Yes, keep it. It is the readable version of what the series list tries to do, and in lec it shows who plays once (VIT, SK, GX and SHFT have one series). If room is short, cut the marks in the list before these lines.
7. Too big: All managers (48 to 716, 317 to 470) holds the best spot on the page for three bits of trivia; the 109 (245,1090) is as loud as anything bar the countdown, for a finished week. Too small: the series-list marks, the crests in the lineup lines and Following, and Next deadlines.
8. A-lec: about right. B-lec: too much, and not because of G2. The navy foot under all nine tiles (y 425 to 558 and 835 to 968) is the black that is not a team's colour; Home sets the same names straight on the ground and is lighter for it. Change the feet, keep G2 black. Separately, G2's black shirt on its black tile needs an edge.
9. Tapped: clear in lec, less so in lck beside DK's white tile (B2). Swap partner: found, but faint (B5). Save team: no, it reads as live (B1).
10. Place: right, under the starters. Bench: right size, the same tile as a starter, so a swap is like for like. Buffs: three wide rows (335 to 972, 618 to 966) for three one-line items is roomy; half the width would do. How often a buff is played I can't judge.
11. Can't judge from my pictures: no phone picture given.
12. Same product: yes. Same bar, type, team-colour tiles with shirts, series list. One seam: Home writes a player as a colour bar, code, name on the ground (62,787); Pick Team as a crest, code, name on a dark foot (112,450). Two regions: one design, yes, with one thing beyond colour: the countdown's backing is a brush stroke in lck (770 to 1440, 130 to 270) and skewed blocks in lec.
13. Clear at about 26px: both series lists, both grounds. Not clear:
    - A lineup lines (about 18px, y 837 and 868): lec MKOI pale blue on the bright ground (323,837; 517,868; 901,868); lec G2 and TH, both small black-and-white (132,837 and 132,868; 1094,868; 1286,837); lck T1, KT and NS, three small reds (517,837; 325,868; 132,868).
    - A Following (about 16px, y 1374, 1440, 1506): the smallest on the page; lec G2 and GX are both black-and-white (1006,1374; 1066,1506).
    - B tiles (about 13px): everywhere, worst as listed in B3.
    - B Last 3 series (y 539): just enough.
14. This week's items (day and time) are right. Next deadlines (day, date and time) carry one part too many: the date already fixes the day, so the day can go; keep the time, since lec's Week 7 moves to 2:45pm. Less than needed: nothing says whose clock the times are on.
15. Neither. Home has the role row, the tier and the shirts. Pick Team is nearer to any fantasy app: take away the role words and Coach Diff and it could be football.

## The owner's calls, in one place

- Bench players in the series list: marked dimmer, or left out (A6)?
- What is the series under a followed manager (A7)?
- Tier crest and role marks: confirmed drawn for this game (A8)?
- One mark for the Coach: board or headset (B6)?
- Prices in ₩ and €, or in gold (B7)?
- "v" or "vs" (B8, taste)?
- The countdown's backing differs in shape between regions: keep, or one shape (Q12)?
