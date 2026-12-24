# LEC fan: Home (A) and Pick Team (B), lec pictures only

Opened: A-lec-1440, A-lec-390, B-lec-1440, B-lec-390. Places are x,y on the 1440 pictures unless marked 390.

Limits, said first:
- I was given no lck pictures, so "two leagues or two colourways" cannot be judged by comparison. The brief also settles it: the regions differ in colour only.
- The task told me to read nothing else in the repo, so the two LEC research files in my lens were not read. Every roster and schedule fact below is from memory and marked "check this".
- A-lec-390 is very tall. Its small detail (crests, role icons, the warning flag) is too small in my picture to judge. I say so where it matters.

---

## A. Home

**1. Verdict:** build after small fixes. It reads as the LEC (the teams, the euro-zone clock in am/pm, a supporters' league, nothing Korean left). The faults are small marks that fight each other, not the layout.

**Two leagues?** Can't judge without the lck picture. What I can see is LEC-true: ten right team codes, team colours, pm times, "FNC supporters", "Pub League EU". There is no voice on the page at all, but the page has no empty state or toast to carry one, and labels are meant to stay plain.

**2. Findings, worst first**

1. **Rosters mix eras: must fix in the data before a tester sees it (check this).** Lineup, col 1 "MKOI BrokenBlade" (148,798), col 2 "TH Razork" (310,798), col 5 "G2 Mikyx" (880,798). From memory BrokenBlade was G2's top and Razork Fnatic's jungler in 2026, and Mikyx left G2 after 2024. I can't know 2027's rosters. A fan spots a wrong shirt on a player before anything else on the page. No layout change: seed the real rosters.
2. **Yellow means two things: should fix.** Flex tile (1104,720): NAVI's tile is yellow, the warning band is yellow, the frame round the column is yellow. Warning strip (772–880,455): yellow triangle cell beside NAVI's yellow shirt cell. I can't tell whether the yellow frame says "warning" or "NAVI". Vitality is yellow and black too (check this), so it will happen often. Fix: draw the state with a non-yellow player (a G2 or MKOI man not starting) and make sure the warning still reads; let the triangle and the words carry it, not a yellow frame.
3. **G2's black shirt vanishes on G2's black tile: should fix.** Mid tile (528,675) and Support tile (912,675). The shirt is only thin white lines; two of seven tiles read as empty black boxes, and they are the league's biggest club and the most captained player. Fix: keep the tile G2's black, lift the shirt off it (a rim light on the shirt, or a charcoal a step lighter behind it).
4. **Crests too small beside opponents and in Following: should fix.** Lineup opponent rows (y 836 and 868, every column) are about 16px; Following's series lines (y 1374, 1440, 1506) about 14px. At that size G2, KC and GX are all dark roundels. Fix: about 24px, as in the series list, or drop the crest there and let the code speak.
5. **The marks for "yours" in the series list are faint: should fix.** Jungle icon right of TH (884,1045) and left of TH (597,1369) are nearly the ground's own colour. The legend "■ YOURS" (900,998) shows a filled square that matches nothing obvious in the rows (the filled time chips, I think). Fix: role icons in full ink; make the legend's mark the same shape as the thing it explains.
6. **The filled key is Fnatic's orange: the owner's call (taste and tribe).** Pick Team key (940,335) is the same orange as the FNC Coach tile (1296,675) and the bench's FNC tile (364,927). An LEC fan reads a big orange block as Fnatic. Options: keep it (it is the page's one key and it does stand out), or pick a key colour no LEC team owns.
7. **No clock is named: the owner's call.** Deadline "Fri 4:45pm" (1162,107), series times (740,1045 on). The LEC's fans sit across UK and central European time. A fan who knows the show's usual start (17:00 CET, check this) sees "5:00pm" and can't tell if it is his clock or Berlin's. Question for the owner: is the manager's own clock assumed and said elsewhere, or should the page name it once?
8. **Later series have exact starts: the owner's call (check this).** 7:15pm and 9:30pm (740,1091; 740,1230). Three best-of-threes rarely run to a fixed 2h15 each; the league gives later starts as estimates (check this). Options: keep exact times, or mark later ones as "about".

**Three weakest:** the yellow clash on the Flex tile; G2's shirt lost on black; the tiny crests under each starter.

**3. Three things that work and must be kept**

- **Team tiles in each club's own colour with the shirt on them** (y 592–756). The job: I find "my G2 two" and "my Fnatic coach" by colour before I read a word. That is how LEC fans see clubs.
- **Each starter's own series under his name** (y 836–868). The job: I see G2 v FNC on Friday under my Captain without leaving the lineup.
- **Series list by day with filled time chips for my series** (506–934, 1045–1369). The job: planning which evenings to watch. The two unfilled rows (VIT v SK, GX v SHFT) drop back correctly.

**4. Brief: missing and extra**

- Missing: nothing. Every item in the brief is on the page. Next three deadlines sit at the foot (y 1584), far from the deadline block they belong to in the brief.
- Mismatch: the brief says "the evening before the deadline". 9h 45m before Fri 4:45pm is Friday 7:00am.
- Not asked for: "14% owned" and "47% owned" on Star and Flop (240,1297; 229,1433); a series line under each Following name (998,1374); the links "Points ›", "All leagues ›", "Following ›"; the region shield beside the team name (68,117).
- Dates check out: 12 Feb, 19 Feb and 27 Feb 2027 are a Friday, a Friday and a Saturday.

---

## B. Pick Team

**1. Verdict:** build after small fixes. The tapped Mid and his swap are clear; Save team does not read as off, a crest vanishes on the dark plates, and the dark total is heavy for the LEC's bright ground.

**2. Findings, worst first**

1. **Save team reads as on: must fix.** (382,1033). An orange outline is the loudest thing in the foot bar; "Reset" beside it (918,1033) is the one that looks greyed. Same on the phone (390: 208,1496). Fix: when there are no changes, drop the orange outline and grey the words, as Reset is.
2. **KC's crest vanishes on the navy plates: must fix.** Navy-on-navy at Caliste's plate (490,440), and as an opponent at (783,487), (916,505) and the bench (120,913). TH's black arch (231,440; 113,487) survives only by its pale rim. Fix: a pale keyline or disc behind every crest that sits on a dark plate.
3. **Rosters: must fix in the data (check this).** As Home finding 1: MKOI BrokenBlade (113,460), TH Razork (242,460), G2 Mikyx (631,460).
4. **Too much dark, and it is the page's dark, not the teams': should fix.** Seven navy plates (y 424–560) under the tiles, two black G2 tiles above them, two more plates on the bench (y 832–966). On the phone, nine navy rows in a slab (390: y 204–780). G2's tiles should stay black; the plates are the page's choice and can lighten (Home sets the same names on the bright ground and reads lighter). The tapped player's white plate must still stand out after the change.
5. **Two framed tiles: should fix.** Tapped Mid has a white frame (372,377); the Flex tile has a yellow frame (776,385) of the same weight for "Not starting". At a glance there are two picked players. Yellow is also NAVI's colour. Fix: one frame only, for the tapped player; the warning keeps its band and triangle.
6. **Name before team in the player panel: should fix.** "Caps" big, then "G2 · Mid" under it (1214,213; 1210,252). The decided rule is team then name.
7. **Orange doubles up: the owner's call.** Save team's orange outline (382,1033) sits under the orange FNC bench tile (113,725). As Home finding 6.
8. **Ownership figures disagree across the two pages (check this): should fix in the data.** Caps "Owned 46%, 1st" among mids (1258,414); Home's Flop, MKOI Jojopyun, a mid, is "47% owned". It may be Week 3 against now, since he is the most sold, but a fan will notice.

**Three weakest:** Save team reading as on; KC's crest lost on navy; the dark slab of plates.

**3. Three things that work and must be kept**

- **The tapped Mid lifted on a white plate, and the bench Mid framed with the swap mark** (372,377 and 113,790; 175,620). The job: I see who is picked and the one man he can swap with, with no words.
- **Euro prices with Form on every plate** ("Form 8.1 €11.6m", 372,541). The job: judging a swap on price and form without opening a card. The euro is right for the LEC.
- **Phone rows write opponents as bold codes, no crests** (390: "Fri v FNC · Sun v MKOI", 183,383). The job: reading who he plays on a small screen. Clearer than the desktop's tiny crests.

**4. Brief: missing and extra**

- Missing: how the bench order is changed is not shown (the two are numbered 1 and 2, nothing more). That may be the state, not a gap.
- Not asked for: the Week 4 series list (1037–1392, 663–1000; 390: y 955–1300); the player panel's Owned, Season, "Last 3 series" and "Among 10 mids" (1037–1392, 330–540); the price move "▲ €0.2m" (1270,285).

---

## Set questions

5. **Which series are mine, and which player?** Which series: yes, the filled time chips do it (6 of 8 filled). Which player: only if I know League's role icons, and the jungle and coach marks are too faint (884,1045; 884,1092). Full-ink icons would do. Too small to judge on the phone picture.
6. **Each starter's series under his name:** worth its room. It is how a fan thinks ("Caps has Fnatic on Friday"), and it shows who plays twice. On the phone it costs one line.
7. **Too big or too small:** too big: All managers in the top-left, above my own lineup (48–716, 316–470), and the "96" for a week that is over (246,1090). Too small: opponent crests in the lineup, Following's series lines, the role marks in the series list. The countdown is huge but it is the page's point.
8. **Black and dark in lec:** Home, about right: the black is G2's own and true to the club; fix the shirt on it, not the tile. Pick Team, too much: change the navy plates under the tiles (and the phone's navy rows), never the team tiles. Most managers will own two G2 players, so this is the usual case.
9. **Tapped and swap:** yes to both, clearly. The Flex tile's yellow frame muddies it. Save team does not read as off; Reset does.
10. **Bench and buffs:** right place. The bench tiles are as tall as the starters', a lot for two players. Layout is the UX reviewer's.
11. **Phone foot bar:** it has what the tapped player needs (Captain, Swap, Full card, Save team). My picture is the whole page top to bottom, so I can't judge what it covers when it sticks.
12. **Same product, one design:** A and B are clearly one product (top bar, ground, type, shirt tiles). The one gap: Home sets names on the bright ground, Pick Team on navy plates. Two regions: can't judge, I have lec only.
13. **Crests:** not clear enough in these places. Home: opponent rows under every starter (y 836, 868); Following (y 1374–1506); MKOI's pale-blue crest on the pale-blue ground in the series list (682,1046; 797,1323). Pick Team: every crest on a navy plate, worst KC (490,440; 783,487; 916,505; 120,913) and TH (231,440). Clear enough: both series lists, the player panel (1172,252). Phone Home: too small in my picture to judge. Phone Pick Team: rows carry none; the series list's are clear.
14. **Days and dates:** day and time is right for this week; fans think in match days. For later deadlines the date is needed, and the day earns its place because Week 7 breaks the pattern (Sat 2:45pm). What is less than needed: whose clock it is.
15. **"Any app"?** Neither. The club-coloured shirt tiles, League's role icons and the winged tier crest are its own. The most ordinary part is Pick Team's buffs list and stats table.

## The owner's calls

- Orange as the key colour beside Fnatic's orange: keep, or a colour no LEC team owns?
- Name the clock once on the page, or leave it assumed?
- Later series: exact start times, or marked as "about"?
- Words on shirts ("estrella" 142,695; "agrumo" 720,676) read as sponsors. The brief says no sponsors and also that shirts are fixed artwork. Keep as artwork, or check they are not real brands (check this)?
