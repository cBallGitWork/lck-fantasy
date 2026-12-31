# The playoffs pop-up

What a manager is told once a split when a stage with raised limits comes next: the new budget and the new most from one team ([spec/12](../../../../spec/12-pages.md#the-playoffs-pop-up)). It opens over whatever page they are on.

**Approved:** Craig, 31 Dec 2026. Asked for in his words, "when the playoffs start, does the user get a pop up with the new budget rules etc", then "make it a bigger prompt, colour/personality etc". Three were drawn in the look of [plate.md](../../plate.md); asked whether to build this one as pictured, he said "Yes, open and build". The teams, figures and times are made up. This binds layout, content and order; plate.md how it is drawn.

| File | Shows |
|---|---|
| `1440.png` | The LCK's Playoffs, six teams left |
| `1440-lec.png` | The LEC's |
| `390.png` | The LCK's on a phone |

`popup.js` drew them: its version C, put over Home on the dev site. In the app, `/?state=playoffs`.

## What binds

1. **The box:** 1,040 wide in the middle of the window on a dimmed page, a heavy ink edge all round. On a phone the whole screen, no edge.
2. **Head**, on the region's backdrop: `LCK · 6 teams left`, then the stage's name, the largest thing in the box. ✕ top right.
3. **A tile per team still in,** best seed first, in one row edge to edge: its shirt on its colour, its crest and code on the plate. Three to a line on a phone.
4. **Two facts side by side:** `Budget`, the figure large, `Was` the old one struck out and `+₩10m to spend`; `Max from one team`, the figure, that many of one team's shirts, `Was 2` and `Coach included`. One over the other on a phone.
5. **One strip:** Free transfers, Remake (`Ready` or `Played`) and Deadline.
6. **Two keys:** Transfers, the one filled key, twice as wide as Rules.

## Controls

- **Transfers**: Transfers. **Rules**: Help, on the rule about the budget.
- **✕**, **Esc**, or a press on the dimmed page: closed. However it is closed, it isn't shown again that split.

## Not drawn

- Teams not known yet: no tiles, and `LCK` alone over the title.
- Other numbers of teams: four stand two to a line on a phone; seven or more stand four to a line there, two rows from 1,000 down, their tiles lower. A last line that isn't full stretches.
- A longer name (`Road to MSI`) is drawn smaller where the line is too narrow for it.
- On a phone too short for it all, the two keys stay at the foot and the rest scrolls under them.

## Placeholders

- The six teams, `1` free transfer, `Ready` and both deadlines. The app shows the season's and the manager's own.
