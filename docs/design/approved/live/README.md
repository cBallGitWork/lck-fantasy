# Live

The Live page: a stream beside the manager's live points (spec/12, Live). It is reached from **Live** in the top bar, whose dot shows while a series is live, and from **Live ›** on Home's stream. It is part of the beta.

**Approved:** Craig, 24 Dec 2026, "All pages are right": Live redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 14 Nov 2026 as the layout and the look; the facts are that picture's unless a rule below says otherwise. The pictures use one made-up season at one moment, Saturday of Week 3 with game 2 live. LCK Cup 2027: T1 1–0 DK, Baron Steal FC on 94, Average 74, Highest 131. LEC Winter 2027: G2 1–0 KC, Baron Steal EU on 34, Average 27, Highest 52. Each player's points for a finished series are Points'; the two live series are Series'. The source is [docs/design/proposals/2026-12-23-reskin/](../../proposals/2026-12-23-reskin/) (`live-notes.md`).

**Changed by Craig, 25 Dec 2026** (approving the bands on every long page): each section's head stands on a band and each group inside a section on a strip ([plate.md](../../plate.md), Parts): one band, Rest of your week, with **Points ›** on it. A rule below that says otherwise about a section's head gives way to this. The pictures are redrawn with it.

**Changed by Craig, 1 Jan 2027**, "Yes, do both": the head's crests a size up, the two-colour line under it, one row shape for every player in two bands, and nothing live and the feed down drawn in this look. The pictures are of the built page, on LCK Cup Week 3's made-up games in both palettes; `page.html` is the drawing of 24 Dec 2026 and `live.html` of 14 Nov 2026, before it. The rules below are this picture's.

Earlier: approved 14 Nov 2026 ("save"; he asked for "live first", and to keep Average and Highest beside the total, "Keep them"); 16 Nov 2026, More shows only when there are streams past the six chips, and lists only those.

| File | Shows |
|---|---|
| `1440.png`, `1440-lec.png`, `390.png`, `390-lec.png` | A series live: T1 1–0 DK, game 2. The video is an empty block |
| `1440-idle.png`, `1440-idle-lec.png`, `390-idle.png`, `390-idle-lec.png` | Nothing live: Sunday morning, KRX v BRO next |
| `1440-down.png`, `390-down.png` | The live feed down, at the same moment as a series live |

`page.html` loads `../shared.js` and `../regions/badges.js`.

## Borrowed

- **Twitch theatre mode**: the video is wide, with a column beside it where chat would be. Flol puts your points there.
- **The LCK broadcast's scorebug**: the two teams mirrored about the series score, then the game and the length.
- **FPL's Points**: your total with Average and Highest, then each player's week points.

## What binds

1. **Top bar:** shared. Live is the page that is on, with a dot in ink before its name while a series is live.
2. **Head, left:** the page's name with the competition and week beside it (`LCK Cup Week 3`). Under them the series: code, crest (64), score, crest, code, the score on a lit block. Past an upright rule, the live mark, `Game 2 · Best of 3` and the game's clock, over each game done: `Game 1`, its winner's crest and its length. Between games there is no clock; a winner not known yet is left out.
3. **The line under the head:** the two teams' colours, half each, edge to edge of the page, as Series'. With nothing live it is the next series'.
4. **Head, right**, over the panel's column: `Your week`, the live total on the region's backdrop, and `Not final` as a filled chip under it; a total of three figures is a step smaller. Average is at its left, Highest at its right. Highest is a link.
5. **Stream and picker:** the stream 16:9, 900 × 506 at 1440, in the main column beside the 420 column; only the video is dark. Under it one chip per stream, up to six, showing name, language and platform. The one you're watching is bold with an ink line under it. A stream that is not live is dashed and lowered, and says `Off`. More shows only when there are streams past the six chips, and lists only those. Languages are written in English.
6. **Your players, two bands:** `Playing now`, your starters in the live series, then `Rest of your week` with **Points ›** at its right. With none of yours playing there is one band, `Your players`, with **Points ›**; with all of them playing, `Playing now` has it.
7. **A row is one shape in every band**, 60 high: his shirt on a tile of his team's colour (the Captain's C on its corner), his role icon, team then name, and at the right his week's points, the Captain's ×1.5 included with its sum before it (`17 × 1.5 25`). The Flex shows the icon of the role he plays. Beneath, each of his week's series as Points writes it: date, opponent, result and that series' points (`13/01 v HLE W 2–1 12`), a live one its games (`16/01 v DK G1 4 G2 1`), one to come its time and a dash. A game that doesn't count is quiet.
8. **The strip:** a player in the game being played has one under his series: the small live mark, the game, his champion, his kills, deaths and assists, and the one line worth most to him (`Kills +1`). A coach has none.
9. **The sums:** every figure in the panel is a week's, so the seven rows add up to the head's total (25 + 8 + 10 + 14 + 14 + 14 + 9 = 94). A coach's series has the result's points in. No bench.
10. **Type:** plate.md's.
11. **Foot:** Riot's notice, with Help, Privacy and Terms at its right.
12. **Phone, head:** the name with the competition and week beside it; the series on a line of its own; then the live mark, the game, the length and the clock. The games done wait for a wider window.
13. **Phone, order:** the stream, edge to edge; one row with the stream you're watching and **More ▾**, which holds every other stream; the total at full width on its backdrop with Average, Highest and `Not final`; the players; with nothing live, the other series under them; the foot, its links above the notice. Two live players and your coach end within the first 860px.
14. **Rows on a phone** are the desk's, the series a step smaller; where his two series don't fit side by side, one stands over the other. Nothing is pinned: no bar at the foot. Live is under More in the top bar.
15. **Two palettes:** the video and the live mark are dark in both: near-black in the LCK, navy in the LEC. A crest that would sink into its ground (DK) sits on a pale disc; KC's has a bright edge of its own and takes none (Craig, 31 Dec 2026).
16. **Nothing live:** the next series stands in the stream's place, on the page's own ground: its day, time (your local time) and length, then a crest and code at each end and the countdown between them on the region's backdrop. Every chip is off. Under the picker, `Also today` (or `Also Sun 17 Jan`), that day's other series, then `Last series`, the latest two with their scores, in the site's one mirrored row with the day at its left. The head has no series; all seven of your players are in one band. The block opens its series. Between two weeks the head names the next series' week, and the total says whose it is: `Your Week 2`.
17. **Feed down:** a bar at the top of the panel, its words the warning's yellow after its triangle: `Live points down`. The points stay at the last reading (spec/11). There is no clock, and no strip has the live mark.

Changed by the reskin:

- The dark stage is dropped; only the video is dark.
- The scorebug moved from under the stream to the head; its white team boxes and black score are gone.
- Your week's total, Average, Highest and Not final moved from the panel to the head.
- The panel's series head (`T1 v DK`, 16 Nov) is dropped.
- The stream is 900 × 506 beside a 420 column, not 984 × 554 beside 360.
- The chip you're watching is bold with a line, not filled; an off chip says `Off`.
- A rest row gained the line of his series; the Captain's sum is written.
- The Carry is the Captain; there is no V mark (spec/04).
- Hangul language names and the sponsor line are gone.
- The old type sizes (44, 28, 20, 14, 12, 11) are dropped.
- The phone, the LEC and the foot's links are new.

## Controls

- **A stream chip**: switches the stream. The pick is remembered for next time (spec/12). An off chip can't be picked.
- **More ▾**: the streams that have no chip: those past six at 1440, every other stream on a phone.
- **Highest**: opens that manager's team for the week (spec/12). On a phone the whole cell is the tap.
- **Points ›**: opens Points.
- **The next series**, or a series under Also today or Last series: opens its [Series](../series/) page.
- **A player**: opens his card (the [player card](../player-card/)).

## Not drawn

- More's list, open; a seventh stream at 1440.
- A player's card, open.
- Signed out, or no team yet (spec/12: the Log in and Pick a team window).
- The `Offline, reconnecting` line.

## Placeholders

| What | Issue |
|---|---|
| Live points | [#34](https://github.com/cBallGitWork/lck-fantasy/issues/34) |
| Final points, Average and Highest | [#33](https://github.com/cBallGitWork/lck-fantasy/issues/33) |
| Series, games, scorebug | [#36](https://github.com/cBallGitWork/lck-fantasy/issues/36) |
| The streams list | spec/12; admin data, no issue yet |
| The stream embed | no issue yet; Twitch and YouTube only in the beta |
| Solo kills and steals at final (Points marks them, this page doesn't yet) | [#34](https://github.com/cBallGitWork/lck-fantasy/issues/34) |
