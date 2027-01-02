# The UI guide: how a Flol screen is put together

**Contents:** [Before you draw or build](#before-you-draw-or-build) · [Pick the page's shape](#pick-the-pages-shape) ·
[Find the part](#find-the-part) · [Where a message goes](#where-a-message-goes) · [Which key](#which-key) ·
[What a colour means](#what-a-colour-means) · [The phone](#the-phone) · [When nothing fits](#when-nothing-fits) ·
[Check it](#check-it) · [Keeping this true](#keeping-this-true)

Start here for anything new on a screen (Craig, 1 Jan 2027: "describe our UI as well as possible so any
decisions can use it for when new things get built"). It says what to reach for. [plate.md](plate.md) holds
the rules and the exact values, [src/parts/README.md](../../src/parts/README.md) each part's options, and a
screen's own picture in [approved/](approved/README.md) its layout. Where they disagree: the newest word of
Craig's, then the approved picture, then the plate, then this guide.

The pictures are the site's own, the LCK's with the LEC's beside or under it, on the made-up week every dev page shows.

## Before you draw or build

1. **Name the job** in one line: what a manager comes here to do. That is the page's one filled key.
2. **Look for the same fact elsewhere.** If another page shows it, show it the same way, with the same part.
3. **Pick the page's shape** below, then the part for each fact. Only then think about anything new.
4. **Draw it in both leagues, at 1440 and 390.** One design; only the colours and the backdrop change.

## Pick the page's shape

| The page is for | Shape | Built from | Look at |
|---|---|---|---|
| Changing your team before a deadline | Name and week at the left, the deadline and countdown at the right; your squad wide, what you tapped beside it; the save bar at the foot | `DeadlineHead`, a squad list, `SquadSide`, `SaveBar` | Pick Team, Transfers |
| Seeing how you did | Your team's name, a big figure on the backdrop, then the week | `PageHead`, `WeekStatus` or the page's own figure, the lineup, `SeriesMirror` | Points, a manager's page |
| Looking things up in a long list | Name over a heavy rule, tabs, filters, one table | `RuledHead`, `Tabs`, `ViewToggle`, `Table` | Stats, Price changes |
| A group and its table | The name, the table wide, its facts in the side column | `PageHead`, `Columns`, `Table`, `SideSection` | Leagues |
| One player, coach or series | A card over the page you came from, its own address | `FullCard`, or Series' own page | Player card |
| A team being named, or its favourite team picked | A head in the team's colour, its name typed on it, the ten crests under it | `TeamHead`, `TeamNameBox`, `TeamTiles` | Settings, the sign-up windows |
| A choice or a short form | A sheet over the page | `Modal`, `Field`, `SheetKeys` | Create a league, Confirm your transfers |
| News a manager must not miss | A poster over the page, once | `Modal poster` | The playoffs pop-up |

![A squad page's head](ui-guide/page-head.png)
![A list page's head](ui-guide/ruled-head.png)

A page of several sections puts each section's name on a band; a page of one list has none.

![A band](ui-guide/band.png)
![Tabs](ui-guide/tabs.png)

## Find the part

| To show | Use | Not |
|---|---|---|
| A player named in a row | `PlayerName`, `RowPlayer` in a table: bar, code, name | The name alone |
| Your squad, to read or set | `SquadTable` from `src/rift`, one 44 high row a player | A new row for one page |
| Your squad at a glance | `SlotRow` of `StarterSlot`, Home on a desk; rows on a phone | Cards |
| A player you tapped | `ShortCard` in `SquadSide`; `FootPlayer` at a phone's foot | A pop-up |
| A player's shirt | `ShirtTile`, on his team's colour | A bare shirt, a crest in its place |
| A team | `TeamCode` in a row, `Crest` from 22px up | A crest in a box |
| Players to buy | `PlayerTable`, the one pick list: next series, price, points, owned | Another order of columns |
| Who he plays | `Opponents`; `RatedWeek` with how hard each is | A sentence |
| The week's series | `SeriesMirror`, by day, each about its time | A list of cards |
| A series' result | `SeriesOutcome`: the W or L square, then the score | A coloured score |
| A rise or a fall | `PriceMove`, `RankMove`: ▲ or ▼ on the chip | Colour alone |
| Overall rank | `OverallLine`, with its tier's crest | A tier in words alone |
| A name, a figure and its move | `ListRow` | A stat tile |
| A label and a figure | `FigureRow` | A stat tile |
| Ranks, stats, anything compared down a column | `Table` | Cards, or a table squeezed on a phone |
| A buff | `BuffKey` where it is played beside other work, `BuffCard` in a column, `BuffIcon` beside a word | A colour or mark of its own |
| Final, Not final, Live | `FinalTag`, `NotFinalTag`, `LiveTag` | New words for the same state |
| The Captain | `CaptainMark`, `CaptainState` | A letter typed in |
| A deadline | `DeadlineDue`, `CountdownFigures` | Another countdown |
| A group inside a section | `Strip` | A second band |

**Your squad and the list you buy from**

![Player rows](ui-guide/player-rows.png)
![The pick list](ui-guide/pick-list.png)

**The lineup, on a desk and on a phone**

![The lineup](ui-guide/lineup.png)
![The lineup on a phone](ui-guide/lineup-phone.png)

**A tapped player**

![The short card](ui-guide/short-card.png)

**The week's series, and a player's results**

![The week's series](ui-guide/week.png)
![Results](ui-guide/results.png)

**Tables and ruled rows**

![A table, your row lifted](ui-guide/table.png)
![A list row](ui-guide/list-row.png)
![Overall](ui-guide/overall.png)

**Buffs:** a colour each; grey once played or when it can't be played this week

![A buff as a card](ui-guide/buffs.png)
![A buff as a key](ui-guide/buff-keys.png)

## Where a message goes

| What you have to say | Where |
|---|---|
| A player may not play | `NewsStrip` on him; `WarningBar` on Home |
| This pick isn't allowed | `Warning` on that player's own row, in words |
| It was added, or removed | `Toast`, gone by itself |
| It was saved | The save bar's own words, or the page that follows |
| This can't be undone, or costs points | In the sheet that asks, over its keys |
| Leaving loses changes | `LeaveGuard` |
| Nothing here yet | `Empty`: a title and at most one short line |
| It didn't load | `ErrorState`, with `Try again ›` |
| Still loading | `Loading`: the layout in quiet bars, never a spinner |
| A rule needs explaining | Rules holds it; the page links to that one rule |

![A warning](ui-guide/warning.png)

Never a sentence saying what a page or a key is for.

## Which key

| The key | Use | How many |
|---|---|---|
| Does the page's job | `MainAction`, filled orange | One a page; a buff's Play on Transfers is the one extra |
| Anything else you press | `OutlinedKey`; `QuietKey` at the end of a row | As needed |
| Goes somewhere | `ArrowLink`, ending `›` | As needed |
| Changes what the page shows | `Tabs` for its parts, `ViewToggle` for a filter, `WeekStep` for a week | |
| Can't be pressed | The same key, grey, with why beside it | |

What isn't saved yet waits in the save bar. What costs points or can't be undone asks first, in a sheet.

![The save bar](ui-guide/save-bar.png)
![A sheet that asks](ui-guide/sheet.png)

## What a colour means

| Colour | Says | Never |
|---|---|---|
| Orange | Press here | Decoration, a heading, a figure |
| Green, red | Up and down; won and lost | Good and bad in general, a minus score |
| Yellow on the dark plate | Look out | A team, a highlight |
| Gold | Captain; first place in a league | Anything that is only important |
| A team's own | This player's or team's, at full strength | A wash behind a section |
| Teal, pink, gold tiles | Remake, Limitless, Double Captain | Any other thing |
| The region's band | A section starts here | A box round content |
| The lifted ground with a bar at its left | Yours | A chosen or a hovered row |

A page that looks flat wants the game in it: shirts, crests, role icons, bands and results. Not a new colour.

## The phone

- A table becomes rows. A side column goes under, or becomes a sheet or the foot's one row.
- Everything you press is 44 high. Keys that act stay at the window's foot.
- The first screen, 844 high, holds the thing you came to do.

## When nothing fits

1. Look again at the two nearest parts. An option on one of them beats a new part.
2. Still nothing: it is a design question. Draw it with `/design`, and Craig approves the picture before it is built.
3. Once a second page needs it, it moves to `src/parts/` with a line in its README and a row here.

## Check it

- Would someone moving from Home to this page think the same hand drew it?
- Is every fact shown the way the page next door shows it?
- Is there one filled key, and is it the job?
- Could any words go without anyone missing them?
- Both leagues, 1440 and 390, with the longest name and with nothing in it?

## Keeping this true

`src/parts/guide.test.ts` fails when this guide names a part or a picture that isn't there. A change to a
part's look takes its picture again: run the dev site as `ui-guide/shoot.mjs` says, then that script.
