# Series in the reskin's look: notes

`series.html` is the approved Series page ([../../approved/series/](../../approved/series/)) redrawn in
[look.md](look.md). State drawn: a finished series, 2–0, on its first tab, Events. `?r=lec` picks the
LEC, `?t=players` the second tab. A proposal; nothing here is approved.

Shots: `shots/series-{lck,lec}-{1440,390}.png` (Events) and `…-stats.png` (Player stats). Events is 927
high at 1440 and its list ends at 833; 1,633 at 390. Player stats is 900 and 1,242.

## What changed in fix round two

From [fixes-2.md](fixes-2.md) (One made-up season, One set of player figures, Every page, Series):

1. **K/D/A is written** `5/1/9` under the head K D A, in each game's cell and in the phone's opened row.
   The sword, skull and hand are gone.
2. **Every mark is one ink** on a quiet tile. Gold lead at 15 is no longer gold. In the LEC the tile is
   the quiet tint, not white (fixes-3, Every page 3 and 10).
3. **No Captain's C and no ×1.5 in You** (spec/12): You is your players' own points from the series, so
   it adds up from the page. LCK 10 + 8 + 4 = 22; LEC 12 + 5 + 7 = 24.
4. **Events rows are 52 high**; the list ends at 833 at 1440. The mark and its name sit side by side in
   the spine. A name carries a count when over one, `T1 Faker (2)`; a coach's line names its games,
   `T1 kkOma Game 1 Game 2` (spec/12; fixes-4 undid the G1 G2 counts).
5. **Left-hand names start at one line**: at the page's left edge at 1440, 16 in on a phone. Only the
   totals and a dash stand against the centre. A filled chip hangs out by its own inset so
   the team bars stay in line.
6. **LEC Player stats is quiet**: game points and W / L sit on the tint; the white chip is a fall's alone.
   W and L are ink, not green and red.
7. **Phone Player stats**: every row ends in Schedule's arrow; the Mid row is drawn opened (arrow
   down, heads K D A, a line a game: champion, K/D/A, points, both teams about `G1`). A closed row reads
   `G1 4 · G2 6`.
8. **Best of 3**. The back link is a 44-high target on both sizes.
9. **Caps scores 12 v KC**, Caliste 7 and Mikyx 5, as Following has them. The LEC's games were redone so
   each side's kills are the other's deaths.

10. **Effective ownership** (fixes-4): a quiet figure by each name on Player stats. At 1440 it sits
    under the name, in line with the team, as the longest names leave no room beside; on a phone it
    follows the team's code. The figures are fixes-2's and Stats' owned; Lucid, BeryL, Lyncas and three
    coaches are made up (kkOma's 18% is Points').
11. **A coach's cell** with no line shows his points alone; a dash is for a game his team did not play.

Also: Player stats at 1440 is one line a row (56 high), so both tabs end near the same place. The foot's
Help, Privacy, Terms were added by the lead (fixes-3), not here.

## What the page holds, and where

| Part | Where |
|---|---|
| Back link, `‹ Schedule` | Top left of the head. Schedule is the page lit in the top bar |
| The score, the head figure | Centre of the head, on the region's backdrop: `2 – 0`, `Best of 3 · LCK Cup · Week 3` and `16 Jan 10:30am` over it, Final under it |
| The two teams | Either side of the score: the crest (120px) on a full tile of the team's colour, the code, the name where it is more than the code, the record |
| The rule under the head | Each team's colour on its own half, edge to edge |
| A cell a game | `Game 1`, a bar of the winner's colour, its crest, `T1 won`, the length, `VOD ↗` |
| You and Average | The end of the games' row: You on a filled plate |
| The two tabs | Centred over the spine: Events, Player stats |
| Events | A row an event, coach's lines under a strong rule. Spine: mark and name. Left team from the left edge, right team from the spine; a dash by the centre where a side earned none |
| Player stats, 1440 | A row a role. Left: player, Game 1, Game 2, series total. Right: total, player, Game 1, Game 2. A cell: champion, K/D/A, points |
| Yours | The name stands on Home's fill for a series that holds your starter (look.md rule 13) |

On a phone: two tiles either side of the score, code, name and record under each; You and Average one
row; a game a row; an event is a short bar, then a player a line either side of a centre rule.

## Left out, and why

- **Player of the Game**: the spec says no POG badge, as no data holds it (spec/12, 8 Dec 2026).
- **The board's team band** over each half: the head says it, and each name carries its team.
- **The round dot** after your players: the filled name is the mark (rule 13).
- **The day** in the dated line: look.md rule 8.
- **Role icons beside names on a phone**: two names would not fit side by side with them.

## Decided while drawing

- **Crests on tiles, not bars**, so each crest is easy to see and the head has full-strength colour.
- **The loser drops to a light weight** (code and figure). This adds Unbounded 300 to the page's fonts.
- **The right team's names stay by the spine** on both tabs. Mirroring them to the right edge would set
  them ragged again or split a name from its total.
- **A long name never shrinks.** On a phone's Events it breaks under its code and its count drops a
  line. A coach's games sit under his name there.
- **Average** (14 and 12) is made up.

## Could not square

- **A 2–1 has nowhere to go** at 1440: a third game cell does not fit beside the names. Not drawn.
- **The ownership figures are owned, not effective**: a popular Captain's real figure would be higher.
  No label says what the figure is; a hover names it. Who to root for is not drawn: the series is over.
- **Schedule's news** says G2 lost their opening series to KC; here, and on Following, they meet in Week 3.
- **The LEC's coaches** (Dylan Falco, Reapered) are from memory: `data/lec/` holds no coach names.

## Three weakest things

1. **At 1440 the left team's names sit far from the spine.** One name at the left edge has about 400px of
   bare ground before its event; the right team hugs the centre. It is the cost of fix 5.
2. **Player stats at 1440 is full.** Champion, K/D/A and points fit a 178px cell with nothing spare; a
   long champion name or a third game breaks it.
3. **KC's pale teal is faint** on the LEC's teal end, and a coach's line takes two lines on a phone.
