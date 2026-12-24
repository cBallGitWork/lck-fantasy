# Panel five, mobile lens, batch a

Leagues, Stats, Schedule, Live, Following, Series. Judged on the 390 pictures in both regions; the 1440 ones opened to see what the phone dropped. Places are in the 390 picture's own pixels, from the top. A picture cannot show how big a tap's hit area is: those are marked "check on a phone".

## Leagues

**Verdict:** build after small fixes.

1. **The foot bar, pinned to the window's foot, 76 high (Create a league, Join a league).** It holds something done once a season, in the page's filled key, and it covers the table: with it there the first screen ends at 768, halfway down the table's first row. Your own row (800 to 858) is off it. Fix: no foot bar on this page; the two keys sit outlined under Your leagues, as at 1440.
2. **Your leagues list, 223 to 553, above the table.** Tapping another league changes a table you cannot see: the only thing that moves on screen is the head figure. Fix: on a phone the tap scrolls to the table, or the list folds to one picker row (the open league's name with a caret) above the table.
3. **The table rows, 742 down.** The Captain column and each row's arrow are gone. A manager can't see who his rivals captained, and nothing says a row opens a manager's team. Fix: the Captain (bar, code, name) at the right of the manager's line; keep the arrow.
4. **The code row, 614 to 658 (PUB-7K2Q, Copy link, Admin).** 60px above the table on every visit, for a link shared a few times a season. Fix: put the code and Copy link inside Admin's menu, or under the table.

## Stats

**Verdict:** build after small fixes; the opened row and the sort list must be drawn first.

1. **Every player row, 433 down, 62 high.** Games, K, D, A and the other seven columns are gone and nothing on the row says they are a tap away. The opened row is not drawn, so the phone has no picture of the page's main job. Fix: draw the opened row, and mark the row (a caret at its right edge) or send the whole row to the player card.
2. **The PTS key, top right of the list, 324 to 378 across, 390 to 432 down.** It is the only way to sort on a phone, and it is drawn exactly as the 1440 picture's sorted-column mark, where the caret means sorted, not a list. Its list is not drawn. Fix: draw it as a fourth picker beside Team, Max price and Span (SORT, Pts), and draw the list open.
3. **The three control rows, 233 to 380.** With the nav rows and head, the first player starts at 433, and nothing stays put: from row 20 it is 1,240px back up to change role or sort. Fix: keep the role strip and the sort key fixed at the top while the list scrolls. Check on a phone.
4. **Owned, second line of each row, LCK rows 14, 17, 19 and 20.** A one-digit figure (6% owned) starts where two digits start, so the column's right edge jumps. Fix: set Owned flush right against the PTS band.

## Schedule

**Verdict:** build as drawn.

1. **LEC, first row, 405 to 459 (4–2 MKOI).** The record sits 10px from a four-letter code; other rows have 30px or more. Two four-letter codes in one row (MKOI v SHFT, NAVI v MKOI) are not drawn. Fix: draw that row and, if it crowds, drop the records' size or move them under the codes. Check this.
2. **Tabs, stage strip and week pager, 210 to 365.** The page's weakest part, not a fault: three rows of controls before the first series, the top two both a row of words with one underlined. Fix, if the height is wanted back: the stage as one picker on the week pager's row. Taste.

## Live

**Verdict:** build after small fixes.

1. **The head's second line, 185 to 215 (scorebug at the left, LEC Winter Week 3 at the right).** With G2 v FNC there is 17px between them. MKOI v SHFT is about 45px wider and will run into the words or wrap. Fix: the cup and week move up beside the title; the second line is the scorebug alone. Check this.
2. **The stream, 225 to 443.** It scrolls away: to read Rest of your week (883 down) the stream is off the screen. Watching and checking points are the page's two jobs and a phone can't do both. Fix: the stream stays under the top bar while the points scroll. Craig's call, below.
3. **The list head, 612 to 650 (T1 v DK).** The third naming of the series in one screen, after the head and the stream's own card, and it costs 40px: the first screen ends exactly on the third live player with nothing to spare. Fix: drop it on a phone; the head already says it.
4. **Highest, right of the total, 540 to 600 down.** The link is the word alone, about 66 by 22, and the only way to the week's top team. Fix: the whole Highest cell is the tap. Check on a phone.

## Following

**Verdict:** build after small fixes.

1. **Followers rows, 2,110 to 2,420: Remove and Block.** Two taps that both cut someone off, side by side, 29px apart, Block only 39 wide. A thumb going for Remove can Block. Fix: one key a row (Remove), with Block inside it or behind a menu.
2. **Following and Followers lists, 1,810 down.** At 1440 they sit beside the feed; here they are under it, three screens down in Week 3 and further each week the feed grows. Unfollowing means scrolling the whole feed. The head's two counts look like the way there but are drawn as figures. Fix: three tabs under the head on a phone (Feed, Following 3, Followers 5).
3. **Cheer / Jeer, top right of each feed row (first at 482, 275 to 374 across).** The page's main repeated action is an underlined link about 22 high, at the far corner from the thumb, directly above the Ended line. Fix: a 44-high outlined key at the row's right. Check on a phone.
4. **The nav rows, 54 to 142.** No page is lit and there is no way back drawn; Series has its back link at the same spot. Fix: the same back link (to Home, where the Following section links from).

## Series

**Verdict:** build after small fixes; the opened stats row must be drawn first.

1. **Player Stats tab, rows from 600, 70 high.** Champions, kills, deaths and assists, each game's win or loss and the coach's objectives are all gone; a row shows two totals and `4 + 3`. The tab is named for what it no longer shows, and nothing marks a row as opening. Fix: draw the opened row (a line a game: champion, K/D/A, points) and mark rows with a caret; or put the champions where `4 + 3` is (K'Sante 3, Rumble 4).
2. **Left half of Player Stats, LEC rows 4 and 6 (Hans Sama, Dylan Falco).** The name runs from 33 to 133 with 17px before the total. A longer name on the left (BrokenBlade, ShowMaker) is not drawn and looks too wide for the 115px or so there. The same check goes for a long name on the left of Following's transfer rows. Fix: draw MKOI v another team with BrokenBlade on the left. Check this.
3. **Left half of both tabs.** Names are set against the centre line, so each team bar starts somewhere else (LCK Player Stats: 39, 62, 69, 78, 81, 83). The eye has no edge to run down. Fix: left-hand names start at one line, 16 in, and the totals alone sit against the centre.
4. **Back link, top left, 148 to 176.** About 78 by 22, in the hardest corner to reach, and it says Schedule though Home's series list and Live also lead here. Fix: 44 high, and name the page you came from. Check on a phone.

## Across pages

1. **The foot bar.** Home and Leagues pin two keys; Pick Team pins the tapped player's bar; Stats, Schedule, Live, Following and Series pin nothing. Home's and Pick Team's hold the page's main act; Leagues' does not. One rule: a foot bar only where the page's one filled key lives.
2. **A row that opens.** Schedule's rows carry an arrow. Leagues' rows drop theirs on a phone; Stats' and Series' Player Stats rows hide most of their figures behind a tap with no mark at all. One mark for it, on every phone list.
3. **Yours, drawn four ways and once not at all.** A filled time chip on Home's series, a dot after the name on Stats, a filled name chip on Series, a pale band with a left bar on Leagues, nothing on Schedule's series rows (the same mirrored row as Home's).
4. **An action as a link or a key.** Accept and Decline are 44-high keys; Unfollow, Remove, Block and Cheer / Jeer on the same page are underlined words. Home uses that link for going somewhere (Points, All leagues), which is right; something that changes or removes should be a key.
5. **Weeks and days disagree.** Home is in Week 4 with Week 5's deadline on 14 Apr; Schedule's Week 4 is 20 to 24 Jan; Leagues' table column is Week 14. Schedule has T1 v GEN on Saturday; Home and Pick Team have it on Sunday.

## For Craig

1. **Top nav rows or bottom tabs?** The plate says the five main pages are bottom tabs on a phone (30 Nov). Every page here has two rows of four at the top instead, 88px, and Home and Leagues use the foot for keys. Which holds for the reskin? It settles whether any page may pin keys at the foot.
2. **Live: does the stream stay on screen while the points scroll?** Pinned, it takes 219px of every screen; as drawn, it scrolls away and you pick between watching and reading.
3. **Stats and Series on a phone: where do a row's other figures live?** In the row, opened by a tap (meant, not drawn), or on the player card, with the phone list only ever showing the sorted figure.
