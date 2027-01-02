# Leagues

Every league a manager is in, and one league's table. Reached from **Leagues** in the top bar, and **All leagues ›** on Home and Points. Drawn at 1440 and at 390, for the LCK and the LEC.

**Contents:** [Drawn before the reskin](#drawn-before-the-reskin) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Controls](#controls) · [Not drawn](#not-drawn) · [Placeholders](#placeholders)

**Approved:** Craig, 24 Dec 2026, "All pages are right": Leagues redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 27 Nov 2026 as the layout and the look; the facts are that picture's unless a rule below says otherwise. The pictures use one made-up season: the LCK Cup 2027 and the LEC's Winter 2027, Week 3 final and Week 4's deadline next. Names, teams and numbers are made up, not roster data.

Earlier: approved 14 Nov 2026 after a first round on 13 Nov; the list moved to the side column on 16 Nov; redrawn 27 Nov with the Captain column, the podium and Overall's panel of Captains and buffs by tier ([spec/08](../../../../spec/08-leagues.md#the-leagues-page)); the states drawn 28 Nov.

**Changed by Craig, 1 Jan 2027**, "Yes, open and build", after eight testers signed up and played a week: a private league with no table yet shows who is in it, over `No table yet` (23). `1440-early.png` and `390-early.png` show it.

`page.html` draws all four pictures: it loads `../shared.js`, and `?r=lec` draws the LEC.

| File | Shows |
|---|---|
| `1440.png` | The LCK. A private league you made, Pub League, open on Season: its code, Copy link and Admin, the table of twelve with your row 2nd and its chase tag, your leagues beside it |
| `1440-lec.png` | The LEC. Pub League EU, the same page: you 3rd, four choices in the filter |
| `390.png` | The LCK on a phone: your leagues first, then the open league |
| `390-lec.png` | The LEC on a phone |
| `1440-early.png`, `390-early.png` | A private league before its first week, 1 Jan 2027 |
| `split-rank.png` | Your rank in Split 2 beside Overall's on Home, Points and here, at 1440 and at 390 (Craig, 24 Dec 2026). The numbers are made up |

## Drawn before the reskin

Their facts hold; their look and layout are this picture's when the state is built. One source draws them: `leagues.html` and `render.js`, the picture chosen by `?v=`.

| File | `?v=` | Shows |
|---|---|---|
| `1440-overall.png` | `overall` | Overall in Split 2, Legend, after the deadline: the pager with Find me. Its top 7, gap and neighbourhood are gone: page 1 is 1st to 50th (Craig, 31 Dec 2026). Captains and buffs by tier under it has moved to [Stats](../stats/) (Craig, 26 Dec 2026) |
| `1440-overall-before.png` | `before` | The same before the next deadline: no Captain or Week column, no tier panel |
| `1440-admin.png` | `admin` | The maker's Admin menu |
| `1440-create.png` | `create` | Create a league |
| `1440-created.png` | `created` | The league made: code, Copy code, Copy link, Open league |
| `1440-join.png` | `join` | Join a league |
| `1440-member.png` | `member` | A league you're a member of: Leave in place of Admin |
| `1440-delete.png` | `delete` | Delete confirm |
| `1440-leave.png` | `leave` | Leave confirm |
| `1440-join-bad.png` | `join-bad` | Join with a code no league has: a red edge, a mark and the spec's line |
| `1440-remove-pick.png` | `remove-pick` | Remove a manager: a Remove key on every row but yours, Done in Admin's place; on a phone it ends the two-line row, over the week and total |
| `1440-remove.png` | `remove` | The Remove confirm, the picked row filled behind it |
| `1440-rename.png` | `rename` | Rename in place: the name as a box with its count, Save and Back |
| `1440-cap.png` | `cap` | 25 private leagues: the list scrolls in place, Create and Join off with the reason |
| `1440-none.png` | `none` | No private league yet |
| `1440-soon.png` | `soon` | A league whose scoring hasn't started; `1440-early.png` replaces it |
| `1440-loading.png` | `loading` | A table on its way: bars where figures go |
| `1440-error.png` | `error` | A table that didn't load |
| `1440-unranked.png` | `unranked` | Before gameweek 1's first series is final (Craig, 23 Dec 2026): no table, the crest's ring and Unranked in the list, no ranks |

Craig's calls on the states, 28 Nov 2026: past eight private leagues the list scrolls in place; an error carries a red warning mark; Unranked is the crest's grey ring with no rank under it.

## Borrowed

- **FPL's Leagues**: my leagues listed (general, then private) beside the open league's table, with rank, move and totals; Create and Join below the list. Research: [docs/research/leagues-page-references.md](../../../research/leagues-page-references.md), shots in [docs/design/references/leagues/](../../references/leagues/).
- **FPL's standings**: 50 rows a page from 1st, with no gap (Craig, 31 Dec 2026), and Find me in the pager, which brings your row into view.
- **The LCK's Legend and Rise groups** (lolesports.com), as a three-way switch on Overall in Split 2.

## What binds

At 1440:

1. **The head.** `Leagues` at the left. At the right, on the region's backdrop, the open league's name and your rank in it as the head's figure, `2nd`.
2. **Two columns** under the head's rule. The open league's table is the main column; `Your leagues` is the side column on the right, 380 wide, behind a thin rule. Both end level.
3. **The league's header**, on one line: its name; `LCK 2027 · from Week 1`; at the right the code as plain bold letters, then Copy link and Admin as quiet keys.
4. **Which table** is a filled segment under the header: Season, Split 1, Split 2 in the LCK; Season, Winter, Spring, Summer in the LEC. The one shown carries the underline.
5. **The table** is thin ruled rows, no box: Rank, the move, Team · Manager, Captain, the week (`Week 3`), Total, then › on every row. In a narrower table the tier's word goes first (its crest stays), then the Captain's crest; Rank, Team, Total and › are always in view at 1001 and wider (Craig, 31 Dec 2026).
6. **Ranks are places**, `4th` (Craig, 1 Jan 2027; the pictures are from before it). 1st to 3rd sit on filled squares, gold, silver and bronze, with a dark figure (Craig, 27 Nov 2026).
7. **A move** is green up or red down on a small flat chip, with its figure; a dash for no move.
8. **Team · Manager**: the manager's country flag leads the cell, so the flags line up; then the team's name in bold, then the person's name, lighter.
9. **Captain**: his team's colour bar, crest and code, then his name. Every crest sits in one box, so the codes line up; a crest that would sink into the ground (DK, MKOI; not KC: Craig, 31 Dec 2026) sits on a pale disc. The Captain and Week columns show only once the week's deadline has passed ([spec/08](../../../../spec/08-leagues.md#the-leagues-page)).
10. **Your own row** has a lifted ground and a bar of full ink at its left. No dot. The chase tag follows your name as a filled chip: `16 pts to 1st`, `+16 clear` when 1st, nothing when level. Overall has no chase tag.
11. **Your leagues**: a `General` bar, then Overall, your country and your team; a `Private` bar, then your private leagues. A row holds a mark, the name, what the league is out of (`of 712,480`, `12 managers`), your rank and its move. Overall's mark is its tier crest, and its name carries the tier (`Overall · Emerald I`); the country's is its flag; the team's is its crest. A private league has no mark.
12. **The open league** is marked in the list as your row is in the table. From the season's second split a row `Overall · Split 2` stands under Overall's, with no mark: your rank in that split and its move. It opens Overall on that split's tab, and is the row marked while that tab is open (`split-rank.png`; Craig, 24 Dec 2026).
13. **Create a league and Join a league** sit under the list, both outlined. The page has no filled key.
14. **The foot**: Riot's notice at the left; Help, Privacy, Terms at the right.

At 390:

15. **Order**: the top bar, the head, your leagues, Create and Join, the open league, the foot. Nothing is pinned.
16. **The head** keeps the backdrop across the full width: `Leagues` over the league's name at the left, the figure at the right.
17. **Your leagues** are one line a league: mark, name, rank, move, ›. What each is out of and the `Your leagues` title are not shown. The open league has no ›.
18. **The league's header** is two lines: the name, Copy link and Admin; under them `LCK 2027 · from Week 1` and the code at the right.
19. **The filter** runs the full width in equal cells.
20. **A table row is two lines**: rank, team's name, the week, Total; under them the move, the flag, the manager and the Captain as bar, code and name, with no crest. On your row the chase tag ends the second line. › ends every row. The head row reads Rank, Team · Manager, Week 3, Total. Double Captain's two stand one under the other, and the row grows.
21. **The first screen** (844 high) holds the table's first rows, yours among them.

The two palettes:

22. Your row's ground is lifted in both: lighter than the dark ground in the LCK, paler than the ground in the LEC, never a dark plate. The bar is white in the LCK and navy in the LEC. The tier crest has a dark keyline in the LEC. The podium's gold, silver and bronze are the same in both.

Changed by the reskin:

- Dropped: the blue title bands and the 2px rule over panels (30 Nov 2026); the boxes round the table and the list; the hangul beside the title; the sponsor in the top bar and the sponsor box.
- Changed: your row's edge was `--banner` (30 Nov), before that white (27 Nov); now full ink, with the lifted ground.
- Changed: a mark before each league in the list (27 Nov); now a private league has none.
- Changed: the season and split tabs are a filled segment.
- Changed: under the name, `LCK 2027 · from Week 1` (spec/08, 9 Dec 2026), where the old picture read `Scoring from Week 1`.
- New: the head's figure; the manager's flag in the table (spec/16); the phone.

Before a private league has a table:

23. **Who is in it.** A strip: `8 managers` at the left, `Week 4 starts Wed 20 Jan 7:45am` at the right. Under it `Team` and `Supports`, then a row a manager: flag, team name, the crest and code of the team they support, ›. Your own row is first and marked as in the table, the rest by name. No filter, and the header says `LCK 2027` alone. A row opens that manager's page.

## Controls

- **A league in the list**: opens its table in the main column.
- **Season | Split 1 | Split 2** (the LEC: Season | Winter | Spring | Summer): which table. On Legend and Rise in Split 2, Total is season points, with a Split 2 column beside it (spec/08).
- **Legend | Rise | All**: Overall in Split 2 only. The pager counts the group shown.
- **A row**: a press anywhere on it opens that manager's page; the team's name is the link, › the sign, and a row under the pointer takes the quiet tint (Craig, 31 Dec 2026). While the maker removes a manager, rows don't open.
- **Code, Copy link**: in the header for every member, at 1440 and at 390.
- **Admin ▾** (the maker): Rename, which edits the name in place; Remove a manager, which picks a row then confirms; Delete league…, which confirms. The maker has no Leave.
- **Leave** (a member): confirms.
- **Create a league**: name and the week scoring starts, from this week on (default this week), then the code with Copy code, Copy link and Open league.
- **Join a league**: a code or a link.
- Back is a key in every sheet, beside the sheet's action.
- **Help, Privacy, Terms**: in the foot.

## Not drawn

- Every state in [Drawn before the reskin](#drawn-before-the-reskin): Overall, Legend, Rise and All, the pager and Find me, a table before the deadline, Admin's menu, Create, Join, Leave, Delete, Remove, Rename, the 25-league cap, no private league, scoring not started, loading, an error, Unranked.
- A split's table, and a league you're a member of, in this look.
- Any of those on a phone.
- The Rift: this picture has none.
- Widths between 390 and 1440. `page.html` holds a tighter step for a laptop; it has no picture. What a narrower table drops is in [What binds](#what-binds), 5.

## Placeholders

| What | Issue |
|---|---|
| Leagues, tables, ranks, moves, Legend and Rise | [#38](https://github.com/cBallGitWork/lck-fantasy/issues/38) |
| Week and total points | [#33](https://github.com/cBallGitWork/lck-fantasy/issues/33), [#34](https://github.com/cBallGitWork/lck-fantasy/issues/34), [#36](https://github.com/cBallGitWork/lck-fantasy/issues/36) |
| A manager's flag in the table | [#510](https://github.com/cBallGitWork/lck-fantasy/issues/510) |
