# UX findings: Home (A) and Pick Team (B)

Pictures opened: A-lck-1440, A-lec-1440, B-lck-1440, B-lec-1440. No phone (390) pictures were given to me, so nothing here speaks for the phone. plate.md not read, as told. Places are x,y in pixels on the 1440 picture, roughly. I could not zoom, so anything about a mark under about 16px is marked "check this".

---

## A. Home

### 1. Verdict
**Build after small fixes.** The layout holds: the eye lands on the countdown, then the key, then the seven shirts. What is wrong is marks and states, not structure.

### 2. Findings, worst first

1. **Must fix. The Jungle role icon is pale in the LEC picture and close to invisible.** A-lec: lineup header (268,569); series list beside TH on Fri (885,1045) and Sun (597,1369). Every other role icon is in the dark ink; this one has stayed white on the bright ground. In the series list it is the only thing that says your Jungle is playing, so the fact is lost. Fix: draw it in the same ink as the other four.
2. **Must fix. The warning yellow is NAVI's yellow.** A-lec: the Flex tile (1010 to 1198, 548 to 893) has a yellow frame round a yellow tile, so the frame vanishes on three sides of the shirt; in the warning row (772 to 878, 430 to 480) the yellow warning box and the yellow shirt tile join into one block. A warning should not look like a team. Fix: a dark keyline between the warning box and the shirt tile, and set the "Not starting" strip dark with yellow words, so it stands off any tile colour. A-lck does not have the problem (DK's tile is white).
3. **Should fix. The series list says a series is yours, but not clearly whose.** Both regions, (540 to 935, 1030 to 1480). The filled time is fast and good. The player is carried by a role icon about 16px, thin, with no name, and the warning on the Flex star (897,1034 in A-lck; 898,1127 in A-lec) is about 10px (check this). Fix: icons at 20px or more, full ink, in one fixed column each side; the Captain's C and the warning large enough to read, or dropped here since the lineup already shows both.
4. **Should fix. Crests are too small in Following, and some LEC crests sink into the ground.** Following sub-lines, both regions (1000 to 1100, 1373 / 1439 / 1505): about 14px, blobs (check this). A-lec lineup rows: KC's navy shield on the teal Flex panel (1094,836) and (1286,867); MKOI's pale blue on blue (325,836), (518,867), (902,867); and in the series list MKOI (682,1045), (797,1323) and KC (682,1138), (797,1277). Fix: no crest under 18px; a light disc or keyline behind any crest whose own colour is close to the ground.
5. **Should fix. Leagues writes rank two ways in one column.** Both regions (1245 to 1300, 1056 to 1212): "1,402" and "3,118", then "2nd" and "14th". The eye has to change gear half way down. Fix: one form for all four.
6. **Should fix. Two figures float far from their labels.** "Free transfers" at (772,391) and its "1" at (1383,391): 600px apart. The bench row (48 to 915, 927): "BENCH" at 48, slot 1 at 240, slot 2 at 630, then 470px of nothing to the right. Fix: the figure beside its label; the two bench players set together at the left, under the first starters.
7. **Owner's call. Sizes against worth.** Last week's "109" / "96" (140 to 350, 1050 to 1130) is the second biggest thing on the page for a week that is over, and Star and Flop take two 104px shirt tiles (48 to 152, 1207 to 1447). All managers (48 to 716, 305 to 480) holds the first screen's left half, above the manager's own lineup. Taste in part: I would shrink last week and question the crowd figures sitting above your own team.
8. **Owner's call. The regions differ in more than colour.** Behind the countdown: a brush stroke in A-lck (770 to 1440, 130 to 280), slanted bars in A-lec (740 to 1440, 95 to 325). The ground: flat in LCK, a blue to teal fade in LEC. The rule says colour only. Also, through my lens: a dark indigo ground (LCK), a gradient ground (LEC), and small tracked capitals over a huge figure ("WEEK 4 DEADLINE", "OVERALL") are all marks of the any-app look. They are held off here by the shirts and the brush, but they are there.

### 3. Keep
1. **Countdown, deadline and the one filled key stacked in one place** (770 to 1392, 95 to 367). Job: "how long have I got, and where do I go" in one look. Transfers as an outline beside it keeps the order of the two clear.
2. **The lineup strip** (48 to 1392, 548 to 893): shirt on its team colour, role above, team then name, two opponents, the C on the shirt, "Not starting" on the tile it belongs to. Job: check seven starters in one sweep without reading.
3. **Series by day with the filled time for yours** (506 to 935, 1030 to 1480), and the league rows where a move has an arrow as well as a colour (1335 to 1392, 1056 to 1212). Jobs: which series to watch; up or down without relying on colour.

### 4. Against the brief
- **Missing:** nothing. Every item is on the page. The next three deadlines sit at the foot (48 to 1392, 1585), 1,100px from the deadline they belong with; fine for their worth, but they are apart from it.
- **Not asked for:** "% owned" on Star and Flop (240 to 345, 1297 and 1433); the series line under each followed manager ("GEN v KT", 1000 to 1110, 1373), which I could not work out the meaning of (check this); the captions "Week 4 so far" (227,317) and "Week 3" (1182,1299); the links "Points", "All leagues", "Following". "Cheer / Jeer" is one link, not two keys (check this is meant).

### Three weakest, by picture
- **A-lck:** role marks in the series list too small; Following crests too small; Free transfers figure floating.
- **A-lec:** pale Jungle icon; warning yellow on NAVI yellow; KC and MKOI crests sinking into the ground.

---

## B. Pick Team

### 1. Verdict
**Build after small fixes.** The layout is right (starters, bench under them, detail beside). Two states are drawn wrong: Save team does not look off, and the warning frame fights the tapped frame.

### 2. Findings, worst first

1. **Must fix. Save team does not read as switched off.** Both regions (193 to 571, 1005 to 1060). Bold full-strength words in an accent outline: this is the same form as Home's live Transfers key. Reset beside it (898,1033) is greyed and reads more "off" than Save does. Only "No changes" tells you. Fix: grey the words and the outline as Reset is; the accent arrives only when there is a change to save.
2. **Must fix. Two tiles look chosen.** The tapped Mid (304 to 440, 192 to 562) has a white frame; the Flex with a warning (710 to 845, 207 to 562) has a yellow frame of the same weight. In B-lck the Flex tile is also white inside, so it looks the more lit of the two. Fix: on this page keep the "Not starting" strip and drop the frame round the whole tile; a frame means tapped or can-swap, nothing else.
3. **Should fix. Who he can swap with rests on one small badge.** Bench slot 1 (48 to 180, 615 to 968) has a white frame and a swap badge (175,620). The five other starters and bench slot 2 stay at full strength, so nothing says "not these". Fix: lower the ones he cannot swap with. The tapped tile and its target also share the same white frame; the lift and the badge tell them apart, just.
4. **Should fix. Buffs are too big for their worth.** (335 to 972, 590 to 967): 637 by 370 for three rows, each with about 340px of empty space between the name and Play, and "Available" said three times beside a key that already says it. They take more than twice the bench's width (260). Fix: three tight rows of about 56px, "Available" dropped; give the room back or let the bench breathe.
5. **Should fix (LEC). Too much dark, and crests lost in it.** B-lec: nine navy plates in a band (48 to 972, 423 to 560, and 48 to 307, 831 to 968) under two black G2 tiles. KC's navy shield disappears on the navy plate at (783,486), (919,504) and (120,912) (check this). Fix: set the plates on the ground as Home does, or lighten them; keep G2's tile black, it is the team's own.
6. **Should fix. The same starter is drawn two ways on the two pages.** Home: role above the tile on the ground, a colour bar then code then name, left aligned, no plate. Pick Team: role inside the tile, a crest then code then name, centred, on a dark plate. Fix: one way to mark the team (bar or crest) and one place for the role.
7. **Should fix. Small type on the plates.** Both regions (48 to 972, 430 to 550): opponents at about 12px with 14px crests, "Form" at about 11px, and "Form 8.1 ₩10.6m" runs edge to edge of a 130px plate (446 to 560, 541). Readable at 1440; I would not trust it on a phone (can't judge, no phone picture). DK's dark crest at 14px on the navy plate in B-lck (122,486), (765,440) is a blob (check this).
8. **Owner's call. The card's foot and head.** "✓ Captain" (1085 to 1168, 594): is it a state (he is Captain) or a key (make him Captain)? It looks like both, and I cannot tell what a non-Captain would show. The card also writes the name first and the team under it (1160 to 1280, 213 to 252), against "team then name".

### 3. Keep
1. **The detail card beside the row, not in the tiles** (1037 to 1392, 195 to 622), with "Among 10 mids" as value then rank in two straight columns. Job: judge the tapped player without leaving the page or widening the tiles.
2. **The tapped tile lifting with a white plate, and the swap badge on the bench target.** Job: see what is in hand and where it can go. Keep the idea; clear the noise round it (findings 2 and 3).
3. **Form and price on one line at the foot of every tile, on one baseline across all seven and the bench** (48 to 972, 541; 48 to 307, 949). Job: compare price and form along the row at a glance. The compact deadline at top right (1037 to 1392, 100 to 150) also earns its place: present, not shouting.

### 4. Against the brief
- **Missing:** nothing I can see at 1440. How bench order is changed is not shown (it may be the same tap and swap). The phone bar: can't judge.
- **Not asked for:** the Week 4 series list (1037 to 1392, 655 to 1105). Each tile already lists its two series, so this is the same fact again, and here it has no "yours" marks. "Among 10 mids", Owned, Season and Last 3 series in the card go past "Form and price"; they are useful, but they are extra.

### Three weakest, by picture
- **B-lck:** Save team looks live; white Flex tile with yellow frame outshines the tapped tile; buffs oversized.
- **B-lec:** Save team looks live; the dark plate band with KC's crest lost in it; yellow frame against white frame.

---

## Set questions

5. **Yours at a glance: yes.** The filled time does it in under a second. **Which player: not reliably.** It needs a 16px icon decoded, and in A-lec the Jungle icon is nearly gone. Bigger icons in full ink, one fixed column each side; or the player's short name.
6. **The opponent is worth its room; the day is doubtful.** Fourteen day words repeat what the series list groups by day straight below. Owner's call; I would keep opponents and let the series list carry the days.
7. **Too big:** last week's total (140 to 350, 1050 to 1130); Star and Flop shirts; the countdown is huge but it is the page's point tonight (will it be that big six days out? owner's call). **Too small:** role marks and the warning in the series list; Following crests; the "1" for free transfers is big but stranded.
8. **Home: about right.** Two black tiles are G2's own colour and the navy warning bar is one bar. **Pick Team: too much.** Change the nine navy plates under the tiles, not the tiles.
9. **Tapped: yes, but the yellow Flex frame competes. Swap target: yes, by one badge; the rest are not lowered. Save team: no, it reads live.**
10. **Bench: right place, right size** (same tile as a starter, directly under). **Buffs: right place, too big** by about half.
11. **Can't judge.** No phone picture was given to me.
12. **Same product: yes** (bar, display face, shirts on team colour, role icons, countdown). The starter tile differs between the pages (B finding 6). **Two regions: one design**, but the countdown's backing shape and the flat against faded ground differ beyond colour (A finding 8).
13. **Clear enough:** both series lists (about 26px) and the card's Last 3 series. **Not clear:** Following sub-lines on Home, both regions (about 14px); Pick Team plates, both regions (about 14px), worst for DK in B-lck and KC in B-lec on navy; Home's lineup rows in A-lec for KC and MKOI, which are close to the ground's own colour. All small marks: check this.
14. **Day and time is right** for the deadline and the series list. **More than needed:** "Wed 14 Apr 7:45am" carries a day and a date; the date alone would do, and in the LCK the time never changes across the three. **Less than needed:** nothing says whose clock "7:45am" is on, for managers watching from abroad (check this is settled elsewhere).
15. **Neither is any app.** The shirts on team colours, role icons, tier crest and countdown are its own. The parts that could be any app: Home's bottom right (Leagues and Following as plain ruled lists) and Pick Team's buffs (icon box, title, "Available", button: a stock settings list).
