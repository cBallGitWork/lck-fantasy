# Help

The rules and a beginner's guide, as FPL's Help (spec/12, Help). Reached from the Help link in every page's foot, beside Privacy and Terms, and from the team-name ▾ menu. Price changes' `How prices move ›` opens `/help#prices`. `Rules` in the top bar opens the Rules tab (Craig, 24 Dec 2026, after this picture).

**Rules approved:** Craig, 1 Jan 2027, "Looks good let the testers looks too": the Rules tab redrawn, every rule open in eight sections, the tabs named Rules and How to play. Eight testers then read it in both leagues, at 1440 and 390: each answered its eight questions right, and all eight preferred it to the page before. Their wording fixes are in the picture. Atakhan went the same day (Craig: "No athkan in league either"). Rules 1, 2, 8 to 14, 16 and 18 below are this picture's; the rest are the guide's.

**Approved:** Craig, 24 Dec 2026, "All pages are right": Help redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 17 Nov 2026 as the layout and the look; the facts and the words are that picture's unless a rule below says otherwise. The pictures use the reskin's one made-up season: LCK Cup 2027 and LEC Winter 2027, the manager Baron Steal FC (Baron Steal EU in the LEC), a budget of ₩100.0m or €100.0m, and in the Deadlines item Weeks 5 to 7 (27 Jan, 3 Feb and 10 Feb at 7:45am; in the LEC 12 Feb and 19 Feb at 4:45pm, 27 Feb at 2:45pm).

**Changed by Craig, 25 Dec 2026** (approving the bands on every long page): each section's head stands on a band and each group inside a section on a strip ([plate.md](../../plate.md), Parts): bands on Flol in 60 seconds, the Help menu and each of Rules' sections; strips on the guide's tables' heads. A rule below that says otherwise about a section's head gives way to this. The pictures are redrawn with it.

Earlier: approved 17 Nov 2026 ("Approved"), after he asked for tabs, plain words "like a real person", FPL's own layout ("go look at fpl", "we need more sections") and then the guide "broken up" into one page a section ("its just sucha long page"); Captain renamed in [#298](https://github.com/cBallGitWork/lck-fantasy/pull/298); the tier crests on Ranks, 28 Nov 2026.

**Contents:** [Files](#files) · [Drawn before the reskin](#drawn-before-the-reskin) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Spec lines owed](#spec-lines-owed) · [Controls](#controls) · [Not drawn](#not-drawn) · [Placeholders](#placeholders)

## Files

| File | Shows |
|---|---|
| `1440.png`, `page.html` | Help tab, first page, the LCK: the intro, Flol in 60 seconds, the Help menu |
| `1440-lec.png`, `page.html?r=lec` | The same in the LEC's palette, with the LEC's words (rule 13) |
| `390.png`, `390-lec.png` | The same on a phone, both regions |
| `1440-rules.png`, `1440-rules-lec.png` | Rules tab, both regions, 1 Jan 2027 |
| `390-rules.png`, `390-rules-lec.png` | The same on a phone |
| `rules-body.mjs`, `rules-marks.json` | Rules' source: every section's words and marks, its styles, and the scoring marks. It was drawn over the site itself, which gave it the head, the icons, the crests and the colours |

The Rules tab in `page.html` and `help.html` is history: `rules-body.mjs` took its place on 1 Jan 2027. `page.html` draws every other picture; it loads `../shared.js` (the made-up season), `../tier-crests/crest.js` and `../regions/badges.js`. `page.html#<id>` opens a page of the guide or a rule.

## Drawn before the reskin

Their facts hold; their look and layout are this picture's when the state is built.

| File | Source | Shows |
|---|---|---|
| `1440-help-step4.png` | `help.html#points-scored` | Help tab, one step on its own page with Back and Next |

## Borrowed

- **FPL's Help** ([notes](../../../research/fpl-help-pages.md)): Help and Rules tabs; the guide's intro, "in 60 seconds", seven steps that say where to click and what to look for, a weekly checklist and a glossary; a Help menu beside the guide; a deadlines section.
- **Flol's own pages**: the tabs are Schedule's; the tier crests are [../tier-crests/](../tier-crests/), drawn large.

## What binds

The 17 Nov README had no numbered rules; these are the picture's.

1. **Head:** the tab's page at the left, `Rules` or `Help`; the competition's name at the right on the head's backdrop. No figure. The top bar marks `Rules` on the Rules tab, and nothing on the guide.
2. **Tabs:** `Rules` and `How to play` on the second line of nav, in display capitals, the chosen one underlined. `/help` opens the guide, the top bar's `Rules` the rules.
3. **The intro:** a band across both columns under the tabs, its first paragraph large at the left, its second at the right. On the guide's first page only.
4. **Two columns under it:** the guide at the left, one page at a time, its title a section head; the Help menu at the right, 452 wide, a rule between them.
5. **Help menu:** eleven lines in the guide's order, the seven steps numbered 1 to 7. The page you are on is full ink in bold; the rest are quiet. No bar and no lifted ground: those mark a row that is yours. Each line is 50 high and never stretches.
6. **Flol in 60 seconds:** a ruled table of six rows: Squad 9, Starters 7, Bench 2, Budget, Captain ×1.5, Buffs 3. Each is its name, its figure in the lit column, its words. Starters' row carries the seven slots' icons, each over its name (Top, Jungle, Mid, Bot, Support, Flex, Coach); Captain's row carries the gold C. The paragraph follows the table.
7. **Back and Next** close a page of the guide, as links: Back at the left, Next at the right. The first page has Next only. The page has no filled key.
8. **Rules:** eight sections, in this order: Your squad, Captain and bench, Transfers, Buffs, Playoffs and splits, Scoring, Deadlines, Leagues and ranks. Nothing folds away. A section is its head on a band, its rule shown on a quiet panel under it, then its rules in two columns, a rule of line between one and the next. Playoffs, Scoring and Deadlines are one column, a paragraph at most 680 wide.
9. **The list of sections:** 232 wide at the left, staying in view as the page scrolls. The section in view is underlined, its rules listed under it in quiet ink. A line goes to its place.
10. **Each section's rule shown:** the seven starting slots, the bench and the three limits; a Captain's 10 × 1.5 = 15 beside Double Captain's 10 × 2 = 20; a week's transfers in five facts; each buff the season has, its icon with no outline, with where it is played, the week after and whether it can be cancelled; a normal week beside the playoffs', what changes set large; a player's series, the dropped game quiet; the deadlines still to come under `Your time`; the ten crests, each over where its tier starts.
11. **The scoring tables:** a row is the line's mark on a square, as Series draws it (a letter for kills, deaths, assists, a series won and lost), its name in bold, its words, the most it gives in a game (`Up to +3`), then its points, large, in a quiet band at the same place in both tables. What takes points comes last. A stat has one name on every page; the coach's table ends in Wins the series and Loses the series.
12. **Ranks:** Iron to Challenger over the section. Under `Your rank` a row a tier that has divisions, Diamond first, IV to I.
13. **The words** are short and plain, a person's. A role is a role, never a position. The names, figures and dates are the season's own, so the built page can name other players than the picture. A buff is listed only where the league has it: the LCK's picture shows Limitless, which its season doesn't have yet.
14. **The link mark** beside each rule's name copies that rule's address. It reads `Copied` for a moment.
15. **Foot:** Riot's notice at the left; Help, Privacy, Terms at the right, Help underlined.
16. **Phone, the frame:** the head is one row, title and competition; the tabs follow; under them one picker, 44 high: the guide's page, or the section in view, with a caret. The picker stays at the top of the screen as the page scrolls. It stands in for the list of sections.
17. **Phone, Help:** the intro stacks. A 60 seconds row is its name over its words, the figure in a lit tile 104 wide at the row's end; Starters' seven icons and names run the row's whole width under it. The Help menu moves under the page, lines 48 high. Back and Next each take their own line.
18. **Phone, Rules:** one column. The slots stand four to a row with the bench in the last; facts are a row each; a buff's icon leads its name. A scoring row is its name over its words, the most and the points at its end. The crests stand five to a row.
19. **Phone, foot:** Help, Privacy, Terms sit above Riot's notice.
20. **The two palettes:** the lit column is violet in the LCK and navy in the LEC. In the LEC a tier crest has a navy keyline, and on a phone the menu's quiet lines are full ink at a lighter weight.

Changed by the reskin:

- Hangul is gone: 도움말 by the title, 감독 by The coach and in the glossary, and the bracket that explained it.
- The sponsor slot and `All sponsors are made up.` are gone. The foot now holds Riot's notice, with the links at its right, not its left.
- The top bar is the reskin's: no LCK page, no Live dot.
- The competition's name moved from beside the title to the head's right.
- The intro is a band across both columns, not the top of the guide's column.
- Flol in 60 seconds is a table with a lit column, slot icons and the gold C, not a list.
- The menu's current line was marked by a left bar; it is now bold ink among quiet lines.
- The scoring rows gained names, and Points moved after Cap per game.
- The rise in Player prices' example was red; it is green.
- Deadlines' greyed placeholders are dates.
- The old "Since approval" note is dropped: spec/06 again has Remake, Limitless and Double Captain, as the page. Bench Boost was dropped after this picture (Craig, 24 Dec 2026, spec/06), so its row and its name in the lines below it go.

## Spec lines owed

None for Rules. The guide's words in `page.html` are behind the spec in three places, and the spec stands: the glossary's Playoffs (spec/03, Knockouts: free transfers as any other week), Remake's free transfer the week after (spec/06), and LEC weeks of one series or two (spec/16).

## Controls

- **Tabs**: Rules | How to play.
- **Help menu**: the guide shows one page at a time; each line opens its page. The intro sits above Flol in 60 seconds only.
- **Back, Next**: step through the guide's pages in order.
- **A line in the list** (1440, Rules): goes to that section or rule.
- **The picker** (phone): the guide's pages on How to play, the sections on Rules; picking one goes there.
- **The link mark**: copies the rule's link.
- **A link to a rule** (`/help#prices`): lands on that rule, clear of the phone's picker. An address the page had before lands on the rule that took its place.
- **Price changes ›**: opens Price changes.
- **Help, Privacy, Terms**: open those pages.

## Not drawn

- The guide's other ten pages in this look, at either width: `page.html#<id>` draws them; `1440-help-step4.png` is the older picture of one.
- The picker's opened list.
- `Copied` beside a link mark.

## Placeholders

- **Deadlines**: each week's date and time come from the competition's schedule data (spec/10); the picture's are the made-up season's.
- **The tables** (scoring lines, buffs, tier cut-offs) are read from the same data the game uses (spec/05, spec/06, spec/08). The build is [#314](https://github.com/cBallGitWork/lck-fantasy/issues/314).
