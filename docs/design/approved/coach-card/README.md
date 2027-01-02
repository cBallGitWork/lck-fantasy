# Coach card

The full card for the coach slot. It opens from **Full card ›** on the coach's short card, or from the coach's name anywhere. It is the [player card](../player-card/) with the coach's lines in place of a player's, and a Roster tab in place of Champions ([spec/12](../../../../spec/12-pages.md), The coach card).

**Approved:** Craig, 25 Dec 2026, "All three are right": the coach card redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 14 Nov 2026. The pictures show the player card's made-up season and moment: T1's kkOma (Season 28, 1st of 10 coaches) and Fnatic's GrabbZ (20, 3rd). The page behind is Pick Team's, or Points' on This week. This binds layout, content and order; plate.md how it is drawn.

**Changed by Craig, 25 Dec 2026** (approving the bands on every long page): each section's head stands on a band and each group inside a section on a strip ([plate.md](../../plate.md), Parts): bands on Season, the split and Past seasons; strips on the weeks. A rule below that says otherwise about a section's head gives way to this. The pictures are redrawn with it.

History: approved 14 Nov 2026 ("save"), after "coach card should be not much differetn from player really".

| File | Shows |
|---|---|
| `1440.png`, `page.html` | The LCK at 1440: History, opened from Pick Team |
| `1440-lec.png`, `page.html?r=lec` | The same in the LEC's palette, with the LEC's teams and figures |
| `1440-week.png`, `page.html?v=week` | This week, opened from Points, Week 3 final |
| `1440-roster.png`, `page.html?v=roster` | Roster |
| `390.png`, `page.html` at 390 | The LCK on a phone: the card as the whole screen |
| `390-lec.png`, `page.html?r=lec` at 390 | The same in the LEC |

**Drawn before the reskin:** `1440-live.png`, `coach.html?v=week`, This week with a series live (T1 v DK, game 2). Its facts hold; its look, layout and words follow the pictures above when it is built. `coach.html` is also the page behind [Compare](../compare/)'s older picture.

## What binds

Everything the [player card](../player-card/)'s "What binds" says of the sheet, head, strip, tabs, History, Past seasons, rail and phone holds here. What differs:

1. **Head:** the shirt is the team's; the crest and `Coach` under the name, then the head coach's legal name. Season's group reads `Among 10 coaches`.
2. **Act row:** from Pick Team, `Sell` and `Compare ›` only: a coach is never Captain and has no bench ([spec/01](../../../../spec/01-squad-and-slots.md), [spec/04](../../../../spec/04-captain.md)). From Points, `Compare ›` alone, at the row's right.
3. **Tabs:** This week, Fixtures, History, Roster.
4. **This week:** the week's band with its total, then each series: day, opponent, result and points at the right. Under it the heads `Game`, `Scored`, `Pts`, a row a game (`G1`, `W` on a solid green square or `L` on a solid red one, the lines it scored, its points), then the series' own row, `Series win +3` or `Series loss −1`. A series' and a counted game's points stand on the lit tile; a dropped game's have none (Craig, 2 Jan 2027). The best 2 games count; a dropped game is in quiet ink, all but its square. A finished series' result has the same square before its score, and so do History and Last 3 series, as on the player card (Craig, 31 Dec 2026; the pictures show ink). The words are Points'. Each series' head stands on a strip, and so do Roster's heads (Craig, 28 Dec 2026).
5. **History** and **Past seasons** have no K D A.
6. **Roster:** the team's players in role order under the heads Player, Price, Owned, Pts: the role's icon and word, the team's bar, code and name, his price, owned and season points. Your own player's row has the left bar and the lifted ground (plate rule 13).
7. **Rail, Season:** First tower, Most drakes, Most barons, Most elders, Quick win, Series win, Series loss ([spec/05](../../../../spec/05-scoring.md)). Total counts every game; Pts only the games that counted, so the two need not agree. Per game is blank on the two series rows.
8. **On a phone** the act row at the foot is `Sell` at the left and `Compare ›` at the right, each on a 44px target.

## Controls

As the player card's. **A Roster row's name** opens his player card.

## Not drawn

- Fixtures in this look; it is the player card's.
- A series live, drawn before the reskin (above): while it runs its last row reads `+3 if won, −1 if lost`.
- His effective ownership for the week (spec/12): as on the player card, this picture has Owned alone.
- This week and Roster on a phone; a team before its first series; a card with a news line; a coach you don't own.

## Placeholders

| What | Issue |
|---|---|
| Coach lines, series, form, ownership | [#36](https://github.com/cBallGitWork/lck-fantasy/issues/36) |
| Prices | [#22](https://github.com/cBallGitWork/lck-fantasy/issues/22) |
| Price moves | [#23](https://github.com/cBallGitWork/lck-fantasy/issues/23) |
| Transfers in and out | [#20](https://github.com/cBallGitWork/lck-fantasy/issues/20) |
| Past seasons before LCK 2025 | no issue yet; as many years as the data allows |
