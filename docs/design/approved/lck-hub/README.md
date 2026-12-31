# LCK hub

The league's own fixtures, results, standings and team rosters, with Sheep Esports' news beside them (spec/12, LCK hub). The top bar calls it **Schedule**, in both regions, and that is how it is reached. There is no separate Fixtures page.

**Contents:** [Drawn before the reskin](#drawn-before-the-reskin) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Spec lines owed](#spec-lines-owed) · [Controls](#controls) · [Not drawn](#not-drawn) · [Placeholders](#placeholders)

**Approved:** Craig, 24 Dec 2026, "All pages are right": the LCK hub redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 15 Nov 2026 as the layout and the look; the facts are that picture's unless a rule below says otherwise. The pictures use the reskin's one made-up season ([../shared.js](../shared.js)): the evening before Week 4's deadline, Week 3 final. In the LCK that is the LCK Cup 2027, Week 4 on 20 to 24 Jan, deadline Wed 7:45am, 9h 45m away; in the LEC, LEC Winter 2027, Week 4 on 5 to 7 Feb, deadline Fri 4:45pm. The series and the manager's squad are that file's; the records and the headlines are made up. The source is [docs/design/proposals/2026-12-23-reskin/](../../proposals/2026-12-23-reskin/) (`schedule.html`, `schedule-notes.md`).

**Changed by Craig, 25 Dec 2026** (approving the bands on every long page): each section's head stands on a band and each group inside a section on a strip ([plate.md](../../plate.md), Parts): one band, News; on a phone the days are strips. A rule below that says otherwise about a section's head gives way to this. The pictures are redrawn with it.

**Changed by Craig, 31 Dec 2026** ("Yes, build them"): one look across Series, Stats and Schedule. Fixtures and Results are the site's one mirrored series row, a size up, with no ›; Standings' last five are green and red squares; Teams' players are rows as on Transfers, each with his shirt, yours lifted. He was shown Results, Standings and Teams at 1440; Fixtures and the LEC follow the same rules and he has not been shown them. The pictures are now shot from the built page.

Earlier: approved 15 Nov 2026, "save", when Craig asked for Sheep's articles with thumbnails, "a full league tab, fixtures in its own tab, results in its own tab", and Teams as its own tab, academy rosters included, "as they would be in the game too" ([docs/design/proposals/2026-11-15-lck-hub/](../../proposals/2026-11-15-lck-hub/)); 16 Nov 2026, Standings names each team once, by its code.

| File | Shows |
|---|---|
| `1440.png`, `1440-lec.png` | Fixtures: Week 4, your starters marked |
| `390.png`, `390-lec.png` | The same on a phone |
| `1440-results.png` | Results: Week 3 |
| `1440-standings.png` | Standings: the two groups |
| `1440-teams.png`, `390-teams.png` | Teams: T1 and T1 Esports Academy |
| `page.html` | The drawing of 24 and 25 Dec 2026, before the built page's pictures |

## Drawn before the reskin

`hub.html` drew Fixtures, Results, Standings and Teams on 15 Nov 2026. Its facts hold; the pictures above replaced its look.

## Borrowed

- **FPL's Fixtures & Results**: one week at a time, with its deadline.
- **lolesports.com**: the stages (Groups, Play-In, Playoffs) by the page's tabs, as a view toggle.
- **Korean press**: the two groups by name, sets won and lost, and the role order top, jungle, mid, bot, support, coach.
- **Home's Week 4 series** ([../home/](../home/)): the series row mirrored about its time, and the marks for your own starters.

## What binds

1. **Head:** the page's name, `Schedule`, with the competition beside it (`LCK Cup 2027`, `LEC Winter 2027`); at the right, on every tab, `Deadline`, its day and time, and the countdown on the region's backdrop.
2. **Tabs:** Fixtures, Results, Standings, Teams, in display capitals, the one you are on underlined. The stage toggle is a filled strip at the right end of the tabs' row, the stage being played underlined; not on Teams. The stages are the competition's own: three in the LCK picture, two in the LEC's. Where they don't fit beside the tabs, as the LCK's four at 1440, they are their own row under them.
3. **Fixtures:** the week by day. The week's line: ‹, `Week 4`, ›, then at the right its dates and `Best of 3`, said once. The two arrows are a pair of quiet outlined keys. Each day stands on a strip, its day and date at the left. Each series is one row 52 high, a rule between two, mirrored about its time: code, crest (40px), time, crest, code, with each team's record outside its code in quieter ink, under a `W–L` head on each side, once, on the first day's strip. No › (Craig, 31 Dec 2026): the whole row is the link, takes the quiet tint under the pointer and has the focus ring. Times are your local time; no time zone is shown.
4. **Results:** the last week by day; in Fixtures' row, the score where the time stood; the winner bold, the loser in plain weight and quiet ink. No ›; the whole row is the link.
5. **Standings:** one table per group: the team's code (named once, by its code), W, L, sets won, sets lost, +/−, Win % and Last 5 (oldest first), each a small square, `W` on green or `L` on red ([plate.md](../../plate.md), rule 25). A row is 44 high. As built (28 Dec 2026; not drawn), each group's head stands on a band as a section's does, and a phone keeps W, L, +/− and Last 5, so the table fits with no sideways scroll.
6. **Teams:** a team picker (a view toggle), then the LCK roster beside its academy (LCK CL) roster, role order, each a row 44 high as on Transfers: role icon and role, his shirt on his team's colour, team bar, code and name, then his price. An academy player has the team's own code. Yours is the lifted row with the left edge. A phone drops the role's icon. The LCK coach is last; there is no academy coach.
7. **News:** a column 340 wide at the right of the tabs and the list, headed `News` with `Sheep Esports` opposite. Sheep's latest headlines as ruled rows 119 high: a small 16:9 picture (96 by 54) at the left, the headline, and under it the day and date (Craig, 31 Dec 2026; the picture predates it) with ↗. Then **More on Sheep Esports ↗**. In the drawing the picture's place holds the team's colour and its crest on a pale disc, two halves for a two-team story; the build shows Sheep's own picture there.
8. **Yours:** a series that holds one of your starters has its time filled. His role's icon (22px) stands on his team's outer side, beyond the record, with a gold C beside the Captain's and the warning triangle on the series a starter may not start. Whoever carries a C or a warning stands outermost. Starters only, not the bench. These are Home's marks, unchanged.
9. **Heights:** a row is the same height in both regions and never stretches. The LCK's ten series end level with News; the LEC's eight end short of it.
10. **No filled key:** nothing on the page is its main act. The only act colour is the rule under **More on Sheep Esports**.
11. **Foot:** Riot's notice at the left; Help, Privacy, Terms at the right.

On a phone (390):

12. **Top:** the wordmark, the region switcher and the account menu, then one row of four pages and **More** ([plate.md](../../plate.md), The phone).
13. **Head:** the name and the competition on one line; under them the deadline and the countdown run the full width on the backdrop, at the size they have at 1440.
14. **Tabs and stage:** the four tabs are one row; the stages are their own row under it, in equal cells 44 high. The week's line follows, its keys 44 square.
15. **Series:** each day is a thin bar, its day at the left and its date at the right. Each series is a ruled row 54 high: record, code, crest (30px), time, crest, code, record, with the `W–L` heads once above the first day. Yours is the filled time alone: no role icons, C or warning.
16. **News** comes after the list, under a heavy rule: rows 96 high, the same picture, headline and date.
17. **Foot:** Help, Privacy, Terms, 44 high, over Riot's notice. Nothing is pinned to the screen's foot.

Changed by the reskin:

- Head: the competition's Korean name is gone; the page's name leads and the competition sits beside it; the countdown is on the backdrop. No KST time beside the deadline or a series.
- The top bar has no `presented by` slot and no dot by Live.
- The stage toggle moved from under the tabs to their row's end.
- A series row is mirrored about its time; `v` is gone. `Bo3` reads `Best of 3`. Records have a `W–L` head.
- Your starters are marked on the series (rule 8): new.
- A headline's date has its day, `Mon 18 Jan` (Craig, 31 Dec 2026). Its picture is a set size, 96 by 54.
- Rules 9 to 17 are new.
- Borrowed: the groups' names are no longer given in hangul.

## Spec lines owed

None. The spec was changed to match this picture on 24 Dec 2026 (spec/12: the LEC's headlines; `Best of 3` written out). Marking a series that holds your starter is the picture's own (rule 8); the spec says nothing of it.

## Controls

- **A tab, a stage:** switches the view.
- **‹ ›:** the week before or after. On Fixtures ‹ is grey on the current week: past weeks are on Results (spec/12).
- **A series:** the whole row opens the Series page.
- **A headline:** opens the article on Sheep Esports. **More on Sheep Esports ↗** opens Sheep's page for the league.
- **A team** in the picker: shows its rosters.
- **A player or coach:** opens his card ([player card](../player-card/), [coach card](../coach-card/)).
- **LCK, LEC** in the top bar: the same page in the other region.
- **Help, Privacy, Terms:** open those pages.

## Not drawn

- The Play-In and Playoffs stages, and a stage not yet started: `Starts Wed 12 Mar` over its matches by round, each a ruled row with its day and time (spec/12; Craig, 31 Dec 2026).
- A later week, with ‹ live.
- Fixture difficulty: spec/12 puts a grid of it on this tab and leaves its drawing to its own design round.
- News hidden when Sheep can't be reached (spec/12).
- Sheep's own picture in a headline's slot.
- A visitor, or a manager with no team in the region: no marks, and the short top bar.
- A week none of your starters plays in; three starters from one team (knockout weeks).
- A series between two four-letter codes: the phone row is sized for it, and `shots/schedule-lec-390-four-letter.png` in the source folder shows one.
- A week of best-of-fives.

## Placeholders

| What | Issue |
|---|---|
| Fixtures, results, standings, rosters | [#36](https://github.com/cBallGitWork/lck-fantasy/issues/36) |
| Prices in 억 (academy prices made up) | [#22](https://github.com/cBallGitWork/lck-fantasy/issues/22) |
| Sheep headlines and thumbnails, from its LCK tag page | [#116](https://github.com/cBallGitWork/lck-fantasy/issues/116), Sheep's permission |
| The Play-In and Playoffs stages | spec/10; data per competition |
