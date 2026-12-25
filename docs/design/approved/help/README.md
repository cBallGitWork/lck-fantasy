# Help

The rules and a beginner's guide, as FPL's Help (spec/12, Help). Reached from the Help link in every page's foot, beside Privacy and Terms, and from the team-name ▾ menu. Price changes' `How prices move ›` opens `/help#prices`. `Rules` in the top bar opens the Rules tab (Craig, 24 Dec 2026, after this picture).

**Approved:** Craig, 24 Dec 2026, "All pages are right": Help redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 17 Nov 2026 as the layout and the look; the facts and the words are that picture's unless a rule below says otherwise. The pictures use the reskin's one made-up season: LCK Cup 2027 and LEC Winter 2027, the manager Baron Steal FC (Baron Steal EU in the LEC), a budget of ₩100.0m or €100.0m, and in the Deadlines item Weeks 5 to 7 (27 Jan, 3 Feb and 10 Feb at 7:45am; in the LEC 12 Feb and 19 Feb at 4:45pm, 27 Feb at 2:45pm).

**Changed by Craig, 25 Dec 2026** (approving the bands on every long page): each section's head stands on a band and each group inside a section on a strip ([plate.md](../../plate.md), Parts): bands on Flol in 60 seconds, the Help menu and each of Rules' seven groups; strips on the tables' heads. Buffs reads 3, and Bench Boost is gone from the words. A rule below that says otherwise about a section's head gives way to this. The pictures are redrawn with it.

Earlier: approved 17 Nov 2026 ("Approved"), after he asked for tabs, plain words "like a real person", FPL's own layout ("go look at fpl", "we need more sections") and then the guide "broken up" into one page a section ("its just sucha long page"); Captain renamed in [#298](https://github.com/cBallGitWork/lck-fantasy/pull/298); the tier crests on Ranks, 28 Nov 2026.

**Contents:** [Files](#files) · [Drawn before the reskin](#drawn-before-the-reskin) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Spec lines owed](#spec-lines-owed) · [Controls](#controls) · [Not drawn](#not-drawn) · [Placeholders](#placeholders)

## Files

| File | Shows |
|---|---|
| `1440.png`, `page.html` | Help tab, first page, the LCK: the intro, Flol in 60 seconds, the Help menu |
| `1440-lec.png`, `page.html?r=lec` | The same in the LEC's palette, with the LEC's words (rule 13) |
| `390.png`, `390-lec.png` | The same on a phone, both regions |
| `1440-rules.png`, `page.html?open=scoring,coach-scoring,ranks#rules` | Rules tab, the LCK: Squad size, How players score, How the coach scores and Ranks open |
| `1440-rules-lec.png`, `390-rules.png`, `390-rules-lec.png` | The same in the LEC, and on a phone in both regions |

`page.html` draws every picture; it loads `../shared.js` (the made-up season), `../tier-crests/crest.js` and `../regions/badges.js`. `page.html#<id>` opens a page of the guide or a rule.

## Drawn before the reskin

Their facts hold; their look and layout are this picture's when the state is built.

| File | Source | Shows |
|---|---|---|
| `1440-help-step4.png` | `help.html#points-scored` | Help tab, one step on its own page with Back and Next |
| `1440-rules-open.png` | `help.html#rules` | Rules tab with Captain, Bench order and automatic substitutions, and Player prices open |
| `1440-ranks.png` | `help.html#ranks` | Rules tab with Ranks open, the tiers as rows from Challenger down |

## Borrowed

- **FPL's Help** ([notes](../../../research/fpl-help-pages.md)): Help and Rules tabs; the guide's intro, "in 60 seconds", seven steps that say where to click and what to look for, a weekly checklist and a glossary; a Help menu beside the guide; Rules as groups of items that open and close; a deadlines item.
- **Flol's own pages**: the tabs are Schedule's; the tier crests are [../tier-crests/](../tier-crests/), drawn large.

## What binds

The 17 Nov README had no numbered rules; these are the picture's.

1. **Head:** `Help` at the left; the competition's name at the right on the head's backdrop. No figure. The top bar marks `Rules` on the Rules tab, and nothing on Help's (Craig, 24 Dec 2026, after this picture).
2. **Tabs:** `Help` and `Rules` on the second line of nav, in display capitals, the chosen one underlined. Help opens first.
3. **The intro:** a band across both columns under the tabs, its first paragraph large at the left, its second at the right. On the guide's first page only.
4. **Two columns under it:** the guide at the left, one page at a time, its title a section head; the Help menu at the right, 452 wide, a rule between them.
5. **Help menu:** eleven lines in the guide's order, the seven steps numbered 1 to 7. The page you are on is full ink in bold; the rest are quiet. No bar and no lifted ground: those mark a row that is yours. Each line is 50 high and never stretches.
6. **Flol in 60 seconds:** a ruled table of six rows: Squad 9, Starters 7, Bench 2, Budget, Captain ×1.5, Buffs 3. Each is its name, its figure in the lit column, its words. Starters' row carries the seven slots' icons, each over its name (Top, Jungle, Mid, Bot, Support, Flex, Coach); Captain's row carries the gold C. The paragraph follows the table.
7. **Back and Next** close a page of the guide, as links: Back at the left, Next at the right. The first page has Next only. The page has no filled key.
8. **Rules:** seven groups in this order: Selecting your squad, Managing your squad, Transfers, Buffs, Deadlines, Scoring, Leagues. A group's name sits over its items, a heavy rule between groups. An item is a ruled row ending in the small arrow, turned down when open. Only Squad size starts open.
9. **Rules' jump links:** the seven groups' names as quiet links at the right of the tabs' line. They are not a filter, so no filled segment.
10. **One width in Rules:** lists and tables run the page's width; a list sets in two columns.
11. **The scoring tables:** a row is the stat's name in bold, its words, Cap per game (players only), then Points. Points is the last column, a quiet band at the same place in both tables. A `+1` is in quiet ink; the other values (`−1`, `+2`, `+3`) are large in the display face. The names are Kills, Assists, Deaths, Gold lead at 15, Solo kills, First blood, Deathless, Quadras, Pentas, Steals; for the coach First tower, Most drakes, Most barons, Most elders, Quick win, then Wins and Loses under `In the series, the team`.
12. **Ranks:** the ten tier crests in one row, Iron to Challenger, 112 wide, each over its name and a bar of its colour. Under them four rows, I to IV, of `Top % of everyone`; a dash where a tier has no such step.
13. **The words** are the 17 Nov picture's, sentence for sentence, with four changes: no hangul; Double Captain scores ×2 (spec/06); a stat's name leads its scoring row; the Deadlines table shows the dates. The LEC reads the same with LEC, Europe's, €, Friday to Sunday, and Caps, G2 and Caliste in the examples.
14. **In the closed items** (`page.html`, not in a picture): Captain's item carries the gold C; Player prices' example shows the rise as a green chip and ends in `Price changes ›`; Deadlines is a table of Week and Deadline, date and time with no day.
15. **Foot:** Riot's notice at the left; Help, Privacy, Terms at the right, Help underlined.
16. **Phone, the frame:** the head is one row, title and competition; the tabs follow; under them one picker, 44 high: `HELP` and the page's name, or `RULES` and the group's name, with a caret. The picker stays at the top of the screen as the page scrolls. It stands in for Rules' jump links.
17. **Phone, Help:** the intro stacks. A 60 seconds row is its name over its words, the figure in a lit tile 104 wide at the row's end; Starters' seven icons and names run the row's whole width under it. The Help menu moves under the page, lines 48 high. Back and Next each take their own line.
18. **Phone, Rules:** lists set in one column. A scoring row is the stat's name over its words, then Cap per game and Points as two narrow columns, Points last. Ranks is a row a tier, Iron first: its colour bar, crest 44 wide, name, and the four figures under I, II, III, IV.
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
- Rules' groups were a side list; they are links on the tabs' line, and Rules runs the full width.
- The scoring rows gained names, and Points moved after Cap per game.
- Ranks ran Challenger down as rows with small crests; it runs Iron to Challenger across, crests large.
- The rise in Player prices' example was red; it is green.
- Deadlines' greyed placeholders are dates.
- The old "Since approval" note is dropped: spec/06 again has Remake, Limitless and Double Captain, as the page. Bench Boost was dropped after this picture (Craig, 24 Dec 2026, spec/06), so its row and its name in the lines below it go.

## Spec lines owed

The spec was changed to match this picture on 24 Dec 2026 (spec/12: Rules' seven groups, price colours).

Four more are words in closed items or other pages of `page.html`, in no picture, and older than the rules of 21 Dec 2026. The spec stands; the words are behind it:

| Spec | The line says | The page's words |
|---|---|---|
| spec/03, Free transfers | 3 free transfers for gameweek 2 | Transfer rules: `Its second week`, `2 free transfers` |
| spec/03, Knockouts | Knockout weeks use the ordinary rules, 1 free transfer a week | Transfer rules: `Playoffs`, `Unlimited, never cost points`; the glossary's Playoffs says the same |
| spec/06, Remake | The week after a Remake still adds 1 free transfer | The buffs: `That week doesn't add a free transfer to your saved ones` |
| spec/16 | LEC weeks are uneven: one series or two | How a week works: each of the 10 teams plays two a week |

## Controls

- **Tabs**: Help | Rules. Help opens first.
- **Help menu**: the guide shows one page at a time; each line opens its page. The intro sits above Flol in 60 seconds only.
- **Back, Next**: step through the guide's pages in order.
- **A jump link** (1440, Rules): moves the page to that group.
- **The picker** (phone): opens the list of the guide's pages on Help, of the groups on Rules; picking one goes there.
- **A rule**: tap its row to open or close it.
- **A link to a rule** (`/help#prices`): opens Rules with that item open and in view, clear of the phone's picker.
- **Price changes ›**: opens Price changes.
- **Help, Privacy, Terms**: open those pages.

## Not drawn

- The guide's other ten pages in this look, at either width: `page.html#<id>` draws them; `1440-help-step4.png` is the older picture of one.
- Rules' other items open (Captain, Player prices, The buffs, Deadlines and the rest): in `page.html`; `1440-rules-open.png` is the older picture.
- The picker's opened list, and its name following the group in view as Rules scrolls.
- Arriving by a link to a rule.

## Placeholders

- **Deadlines**: each week's date and time come from the competition's schedule data (spec/10); the picture's are the made-up season's.
- **The tables** (scoring lines, buffs, tier cut-offs) are read from the same data the game uses (spec/05, spec/06, spec/08). The build is [#314](https://github.com/cBallGitWork/lck-fantasy/issues/314).
