# Mobile findings: Home (A) and Pick Team (B) at 390

Lens: can a manager do the page's job on a phone, one thumb, no zooming or hunting.

What I opened: A-lck-390, A-lec-390, B-lck-390, B-lec-390, each whole and in 844-high slices at double size. I was not given the 1440 pictures, so "nothing lost from desktop" is **not judged**. Places are given as y from the top of the 390 picture. Sizes are measured off the pictures and are approximate (within a pixel or two). Anything about what the foot bar covers on a real screen is **check on a phone**: a full-page picture cannot show it.

---

## A: Home

**Verdict: build after small fixes.** Every job in the brief is on the page, nothing is clipped and nothing scrolls sideways, but several taps are under 44 high, the series list's marks are too small to read, and the page's one filled key needs confirming as pinned.

### Findings, worst first

1. **Must fix (check on a phone). The Pick Team and Transfers keys sit at the very foot** (A-lck y 3220–3295, A-lec y 3125–3201), after Riot's notice. If that bar is pinned to the screen, good: the main action is under the thumb. If it is not pinned, the page's one filled key is four screens below the countdown it belongs to. Confirm it is pinned. Either way the keys end about 10px above the bottom edge, inside the iPhone's home-bar zone: add safe-area room below them.
2. **Must fix. Taps under 44 high.** Nav rows are about 36 high each (y 52–124); the LCK / LEC switcher is about 29 high (y 11–40, top bar) and each half about 62 wide; the account menu (top right) the same height; the text links Points (y≈995), All leagues (y≈2230), Following (y≈2515) and each Cheer / Jeer (A-lck y≈2572, 2638, 2704, right side) are about 28 high. Give each a 44-high hit area; the rows have the room.
3. **Must fix. The series list's role marks are too small to do their job** (A-lck y 1705–2125, A-lec y 1690–2060). Icons are about 14–16px with no label, the Captain's C on top is about 8px and the warning triangle about 8px. The Jungle icon, three thin strokes, nearly vanishes: A-lck Thu row left of GEN (x≈56, y≈1795) and Sun row right of GEN (x≈330, y≈2123); A-lec Fri row right of TH (x≈332, y≈1707). Draw them at 20px or more with a heavier Jungle mark, or drop them and let the tile alone say "yours" (see question 5).
4. **Should fix (check this). The Not starting flag will hit the role label on a longer role.** A-lck Flex row, y 924–1002: "FLEX · TOP" ends about 20px before the "Not starting Wed" flag. "FLEX · SUPPORT" is about 28px longer and would run under the flag. Move the flag to the series line, or drop its day (the strip above already says it).
5. **Should fix (check this). Long names have no drawn answer.** "Baron Steal FC" (14 letters) already fills the top bar's right side beside the switcher (y 11–40) and about 245 of 390px as the heading (y≈155). A 20-letter team name, or a long league name against its rank (Leagues, y 2260–2440), needs a rule: cut with an ellipsis, or wrap.
6. **Should fix. Crests in the starters' opponent lines are about 17px** (y 535–1080, third line of each row) and about 18px in Following. At that size they are told apart by colour only; see question 13 for which fail.
7. **Should fix. The one deadline that breaks the pattern is not marked.** A-lec Next deadlines, y 2946–3030: Week 5 and 6 are Fri 4:45pm, Week 7 is Sat 2:45pm, drawn the same as the others. That is the cell a manager must not miss; give it a mark.
8. **The owner's call. The nav takes two rows of four (72px, y 52–124) and Pick Team and Transfers then appear again in the foot bar.** On a phone that is about 200px of an 844 screen showing the same two links twice. One row that scrolls sideways, or a menu, gives back 36px. Taste and product both; yours to call.

### Three that work and must be kept

- **The countdown** (y 240–350): the deadline can be read at arm's length, with the day and time above it. That is Home's first job.
- **The warning strip** (y 425–481): full width, 56 high, shirt, team then name, the day, a chevron. One easy tap to the one thing that needs doing before the deadline.
- **Each starter's row** (y 535–1080): shirt tile in the team's colour, role, team then name, his series with days. A manager sees who plays when without leaving Home, and the figures in Leagues and All managers line up on the right edge.

### Three weakest, each picture

- **A-lck:** the series list's role marks (y 1705–2125); taps under 44 (nav, switcher, text links); DK's black crest lost on the dark ground (y≈548, y≈1722).
- **A-lec:** the series list where six of eight series are marked, so the mark stops marking (y 1690–2060); MKOI and KC crests fading into the blue-teal ground (y≈613, y≈769); small navy type (about 13px series lines) on the bright gradient, the lowest contrast on the page: check outdoors on a phone.

### Brief: missing, and extra

- Missing: nothing. Next deadlines and the two keys are in, but at the foot, 2,300px or more from the countdown the brief groups them with.
- Not asked for: "% owned" on Star and Flop (y≈1165, y≈1228); a series under each Following name (y 2572–2720); the "Week 3" and "Week 4 so far" tags beside Following and All managers.

**As a native app:** the eight links become four or five bottom tabs with the rest under More, the foot keys sit above the tabs, and the page pulls to refresh.

---

## B: Pick Team

**Verdict: build after small fixes.** The whole squad fits one screen and the tapped player is plain to see, but Save team looks live, the foot bar is tall enough to hide the swap target on a real screen, and several keys are under 44.

### Findings, worst first

1. **Must fix. Save team does not read as switched off** (B-lck y 1570–1612, B-lec y 1476–1518). It has a bright orange outline and full-strength bold words: it looks like a live outlined key. Only "No changes" beside it and a greyed Reset say otherwise. Grey its outline and words to Reset's strength, and keep the orange for when there is something to save.
2. **Must fix (check on a phone). The foot bar is about 103px in two rows** (player row y 1514–1563, save row y 1563–1617 on B-lck) **and will sit over the bench.** The squad ends at y≈794. On a full 844 screen the bar starts at about y 741, so bench 2 is under it; with Safari's own bars showing, bench 1, the very player Faker can swap with (y 678–738), is under it too. Show one row at a time (the player row while someone is tapped, the save row once there are changes), or fold them into one, and take the nav to one row.
3. **Must fix. No safe-area room under the bar.** Save team ends about 5px from the bottom edge (y≈1612 of 1617), inside the iPhone's home-bar zone. Add the inset.
4. **Must fix. Keys under 44.** Captain and Swap are about 35 high with about 7px between them (y 1521–1556); Full card is a text link about 25 high beside them; the three Play keys are about 35 high (y 875–910); the swap key on the bench row is about 30 by 30 (x 338–368, y 692–722); nav rows about 38 (y 56–132). Grow each to 44 with 8px or more between Captain and Swap.
5. **Should fix. The players he cannot swap with look the same as before the tap.** Only Bdd gets a white outline and a swap key (y 678–738); Siwoo also has an outline, in yellow, for Not starting (y 527–594). Two outlined rows on one screen. Dim the seven rows that are not candidates, so the answer is the only bright thing left.
6. **Should fix (check this). "✓ Captain" in the bar** (x 145–231, y 1521–1556): Faker already wears the C. Does the tick say he is Captain, or is it the key to make him Captain? One picture can't tell me; the two states need to look different.
7. **Should fix (check this). No way to change bench order is drawn.** The bench shows "1 · MID" and "2 · JUNGLE" (y 678–794) with no handle or arrows. If order is changed by tapping two bench players, say so in the build issue; a drag handle on a phone would fight the page's scroll.
8. **The owner's call. In the LEC picture the squad is nine near-black plates filling the first screen** (B-lec y 204–794). See question 8. Taste, but note the phone's side of it: white on navy is the easiest type to read outdoors.

### Three that work and must be kept

- **The whole squad on one screen**: seven starters and two bench in about 590px (y 204–794), each row 64 high, a full-width tap. Setting a team needs no scrolling to see everyone.
- **The tapped row turned white** (Faker y 329–399, Caps the same): no doubt who is in hand, in both palettes.
- **Form and price in one right-hand column** (x 310–370 on every row): the figures line up, so comparing the tapped Mid with the bench Mid is one glance down the edge. Opponents written as bold codes with no crests keep the line legible at this width.

### Three weakest, each picture

- **B-lck:** Save team looking live (y 1570–1612); the two-row foot bar's height and missing safe area (y 1514–1617); keys under 44 (Play, Captain, Swap, bench swap).
- **B-lec:** the same Save team fault, sharper here because orange outline on teal is the page's loudest thing (y 1476–1518); the same bar; Mikyx's black G2 shirt tile sinking into its near-black plate (y 464–527), where Caps's reads only because his row is white.

### Brief: missing, and extra

- Missing: a visible way to set bench order (finding 7). Save team is drawn but not as off (finding 1).
- Not asked for: the Week 4 series list (y 940–1415); Reset; Full card; the Not starting flag (worth keeping). The series list costs 475px below the job and, unlike Home's, does not mark your series.

**As a native app:** the foot bar becomes a sheet that rises when a player is tapped, Save sits in the top bar or above bottom tabs, and bench order is press-and-hold to drag.

---

## Set questions

5. **Which series are mine: yes at a glance in the LCK picture** (purple time tile, six of ten). In the LEC picture six of eight are marked, so the tile says little. **Which player: no.** You must turn a 14px icon into a role and the role into a name, and the Jungle icon is too faint to see. To make it readable: icons at 20px or more in one fixed slot each side, a heavier Jungle mark, drop the tiny C and triangle; or let a tap on the row name the players.
6. **Yes, worth its room.** The row's height is set by the shirt, so the line is nearly free, and "who plays when, against whom" is what a manager abroad opens Home for. It also makes the series list's player marks the less needed of the two.
7. **Too big:** last week's total (y 1040–1100), as large as the live countdown for a week that is over; the Star and Flop shirt tiles (64px, y 1130–1250). **Too small:** the series list's role marks; crests in the opponent lines; the text links; Next deadlines, small and at the very foot.
8. **Home: about right.** The warning strip is the heaviest dark thing and has earned it. **Pick Team: too much**: nine dark plates leave the bright ground as a 12px frame and it reads as the LCK page in a teal border. Change the plates, not the tiles: a pale plate with dark words would let each team's tile, G2's black included, stand out as its own colour. The owner's call; dark plates are the more legible outdoors.
9. **Who is tapped: yes**, the white row. **Who he can swap with: fairly**, the white outline and swap key on Bdd, but nothing else dims and a second outlined row (yellow, Siwoo) sits near it. **Save team as off: no**, it reads as live.
10. **Right place, right size.** Bench directly under the starters in slightly shorter rows; buffs straight after as three equal cells. Only the Play keys are too short (35).
11. **It works as an idea**: it names the player (team bar, team, name) and puts Captain, Swap and Save in thumb reach. In the picture it covers nothing, because it sits after the notice. On a real screen its 103px will cover the bench (check on a phone), and it has no safe-area room.
12. **Same product: yes.** Top bar, type, shirt tiles, role icons and countdown match. One mismatch: Home draws a starter as shirt, icon, text on the open ground with crests; Pick Team draws him as icon, shirt, text on a plate without crests. **Two regions, one design: yes on Home; on Pick Team the LEC's dark plates blur it.**
13. **Not everywhere.** Clear: Pick Team's series list (about 26px), both grounds. Passable: Home's series list (about 22px). **Not clear:** Home's starter opponent lines (about 17px) and Following rows (about 18px). On the dark ground: DK's black disc disappears, BRO's thin green lines break up. On the bright ground: MKOI's pale blue and KC's teal fade into the blue-teal; SK and SHFT are both purple and differ only in outline. I judged these from double-size slices; check at true size on a phone.
14. **Day and time (Wed 7:45am): right**, no more and no less. **Day, date and time in Next deadlines: fits in three lines at 390, nothing cut.** One of day or date could go without harm on a phone; the day is the one a manager plans by. **Less than needed:** the deadline that changes day and time is not marked (finding A7), and nothing says whose clock the times are on. Check this: a manager abroad needs to know they are his local times.
15. **Neither is "any app".** The shirt tiles in team colours, role icons, tier crest and the big countdown are its own. The plainest parts are Pick Team's lower half (buff cells and series list) and Home's Leagues block.

## Calls for the owner

- Pick Team in the LEC palette: keep the dark plates (best type contrast outdoors) or go pale (team tiles stand out, matches Home).
- Nav on a phone: two rows of four, one scrolling row, or a menu.
- Next deadlines: stay at the foot of Home, or move up beside the countdown as the brief groups them.
