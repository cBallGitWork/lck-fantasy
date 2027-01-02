# src/parts

Which part shows what, with pictures: [docs/design/ui-guide.md](../../docs/design/ui-guide.md).

**Looks with no part of their own** are classes in `src/theme/base.css`: `display-face` (the wide heavy face), `caps-label` (small capitals), `on-plate`, `on-frame` and `on-band` (a ground with its own inks), `quiet-box` (a quiet key's box). Put the class on the element; never write one out again in a page's CSS (`src/theme/shared-looks.test.ts`).

**Contents:** [frame/](#frame) · [controls/](#controls) · [display/](#display) · [card/](#card) · [text/](#text) · [util/](#util)

Parts shared by two or more screens, each drawn one way everywhere (`docs/design/plate.md`, Parts and States). Each has its own CSS file, using theme tokens only. Import them from `src/parts` (`index.ts`), never from a folder inside it. The server (`convex/`) never imports `src/`: what both share is in `shared/`. Parts never import `src/rift`; the Rift builds on the parts.

- `words.ts`: the shared parts' words, named once (`flexAs`, `Flex · Top`, on Home, Pick Team and the profile); a figure's format stays in `text/figures.ts`.

## frame/

The page's frame and its sections.

- `AppFrame.tsx`: the app's frame: the page's title, its one live region, and where focus goes when the page changes (`pageFocus.ts`).
- `TopBar.tsx`: the top bar, 72 high: Flol, the eight pages and Rules (Help's Rules tab) with `active` underlined, the region switcher where the site opens more than one region, the account menu (My profile, Settings and Help); a visitor's only Stats, the hub, Rules and `Log in ›`. Under 1240 wide the pages take their own row, and on a phone it is four of them and More, which opens the rest over the page; a visitor's few stay one row with no More.
- `TeamHead.tsx`: a head in a team's colour, its crest on a dark block cut on a slant; the backdrop with no team chosen (the sign-up windows, Settings' team). The page gives its height and its crest's measure.
- `PageFrame.tsx`: the top bar, then the main column and the 360px side column, 48 each side (16 on a phone); the foot: Riot's notice (`RIOT_NOTICE`) at the left, Help, Privacy and Terms at the right. `accountOn`, the page opens from the account menu, so the team's name carries the top bar's rule (Settings); `footMore`, what the foot holds after Terms (Settings' privacy email); `footClassName`, the page's own class on the foot; `flush`, no room under the main column. `page-frame__body` is the class of the body under a page's own head: the heavy rule from edge to edge and the frame's sides at every width (Pick Team, Transfers, Points, Live, the front door, between the splits); `page-frame__body--flush` starts straight under the rule, where a page's tabs stand (Schedule, the profile) or its first band (Settings).
- `Columns.tsx`: the frame's two columns (main, then the 360px side) for a page whose head runs full width above them.
- `PageHead.tsx`: the page's name in the display face, ‹ week ›, its tags, up to three quiet figures, a link, and what else stands on the name's line; the head figure at the right on the region's `Backdrop`; its CSS holds the squad pages' week, deadline and views there.
- `RuledHead.tsx`: a page's head over a heavy rule the page's width, its name at the left, its figure at the right (Stats, Price changes).
- `DeadlineDue.tsx`: the right of a page's head: `Deadline` over its day and time, then the countdown, its type and gaps one way (`DeadlineHead`, Stats, Schedule, the front door); the page places it, stands its `Backdrop` and steps its figures down on a phone.
- `DeadlineHead.tsx`: the head of a page that works to the week's deadline (Pick Team, Transfers): the page's name and the week, what the page stands beside them (`children`, a link; `views`, Pick Team's two views, on a row of their own under 1240), then `Deadline` (or its `label`: `Transfers open` between the splits) over its time and the countdown on the `Backdrop`; two short lines on a phone, or with `wide` the countdown keeping the width.
- `Backdrop.tsx`: the backdrop behind a head figure, the one thing a region changes besides colour: the LCK's two brush strokes, the LEC's slanted bands of squares; it fills the box its page gives it; `centred` ends the drawing inside the box at both ends (Series' score).
- `Panel.tsx`: a section with no box round it: a rule over it, its name in display capitals, its note and link beside it; `flush` for a head that holds more than a name, in a row at the body's size; `titleAs="div"` makes that head a row, not a heading; `panel__rows`, a table's ruled 40px rows.
- `SectionHead.tsx`: a main-column section's head: its name in display capitals, then its note (`noteClass`, a page's own class on it); its CSS is every section head's (`Panel`, `SideSection`). `band` stands any of the three on the band (`Band.css`), `card` the smaller one in a player's or a coach's card.
- `Strip.tsx`: the strip over a group inside a section: a day, a week.
- `FoldPanel.tsx`: a `Panel` on a band that a phone shuts to the band alone, a key that opens it; at any other width always open. `ShutPanel` is the shut one, for a section shut on a desk too (Transfers' Confirmed).
- `SideSection.tsx`: a side column section: a rule, its name in display capitals, its count or state at the right.
- `FootBar.tsx`: the phone's foot bar: a page's keys in one row, pinned to the window's foot; not drawn on the desk.
- `SaveBar.tsx`: the save bar pinned to the window's foot: the count of changes, the page's one filled key, then the key that drops them set apart past a rule (`No changes`, `Save team`, `Reset`); `aside`, the measure of the page's column at the right, ends the group where the main column does; `waiting` lists the changes on the band's colour beside a narrower key, and `tray` on a band over the row where they don't fit (Transfers); on a phone the page's own row (`over`) stands there in the bar's place, or over it with `stacked`, while there is something to save.
- `LoadingPage.tsx`: `LoadingPage`, a page before its answers are here, its title over quiet bars; `BarePage`, a page with only its title; `LoadingFlol`, the same at an address with no page of its own.
- `Redirect.tsx`: `Redirect`, sends the browser on to another page, the loading layout standing meanwhile; use it, never a bare `Navigate`, so a page that only sends on is never seen.
- `pages.ts`: `PAGES`, each page's frame and top bar item; `useScreenHere`, the page at the address; `useItemOnTheWay`, the top bar item of a page just followed.
- `NeedsTeam.tsx`: a page only a manager with a team has (Home, Pick Team, Transfers, Points, Live): anyone else goes to the pick-a-team page; the loading bars until the server says; `SeasonOver`, a squad page once every deadline has passed.
- `NoSuchPage.tsx`: an address that names nothing: the page's frame, one line and at most one link on (`No such player`, `Stats ›`).
- `Placeholder.tsx`: a dashed box with one word (a photo to come).

## controls/

Keys, links, tabs, sheets and fields.

- `WeekArrow.tsx`: `WeekStep`, `‹ Week 3 ›` on every page that steps through weeks; each `WeekArrow` a 32px key, a link or a button, disabled where there is no week that way; `quiet` is the new look's pair of quiet outlined keys, 44 square.
- `ViewToggle.tsx`: butted keys, the chosen one on paper (`Rift view | Card view`); `filled`, the new look's filter, one filled strip with its chosen cell underlined (Stats' roles).
- `Tabs.tsx`: a page's or a card's sections, the chosen one underlined, as a tab list, each known by its id and showing its `nameOf` word, and any mark after it; `display`, a page's own tabs in display capitals (Stats); `band`, those on a band, sharing a phone's width; `TabPanel`, the chosen one's section.
- `ArrowLink.tsx`: a link, bold with a rule in the act colour under it, ending `›` (`go`), or `↗` leaving Flol (`out`); `GoWord`, its words inside a larger link.
- `GoLink.tsx`: a link inside Flol through the router, typed by `src/paths.ts` (`Go`).
- `Menu.tsx`: a key that opens a list of links and actions (a league's Admin menu; the account menu once its items are settled); `fromLeft`, its list starts at the key's left (the front door's Sort).
- `SideOver.tsx`: a page's right column; in a window with no room for it beside the page (1240 and under) not drawn until `open`, then over the page as a sheet is, shut by Esc or the browser's Back (Transfers' player list).
- `Modal.tsx`: a sheet (544) over a dimmed page; ✕, Esc, focus kept inside. A sheet shows its title. `full` is the full player card's: a sheet 1184 wide at the page's top, the whole screen on a phone, its top row the `name` it is given (shown on a phone) and Close as a quiet key. `wide` is Compare's, 1280 wide; `act` is a key beside Close in the phone's top row. `poster` is the playoffs pop-up's, 1040 wide in the middle of the window, its child drawing its title.
- `Field.tsx`: a form field: label above, 40px, an error line under.
- `Select.tsx`: a choice from a list, 40px, edged, with its words before a choice (`Choose a team`); `plainOptions`, options that are their own words.
- `Toast.tsx`: a short message at the foot of the page that goes by itself after `TOAST_MS` (`Kingen added`, `Max 2 from T1`); `useToast`, a page's own.
- `SheetKeys.tsx`: a sheet's foot: `Back`, a text link, then its main action (a league's Leave, Following's Block).
- `TeamNameBox.tsx`: the team's name being typed, in a white box at a head's size, stepping down so the longest name shows whole (the sign-up windows); `card`, a step smaller on a card (Settings).
- `TeamTiles.tsx`: one team to choose from a region's ten, each its crest and code, the chosen one on the frame's white edged in its team's colour (the sign-up windows, Settings' favourite team); `TeamOption`, a team on offer.
- `MainAction.tsx`: the screen's one filled key; disabled with its reason; `wide` and `tall` fill its box. `className` and `keyClassName`, the page's own classes on the action and its key (Settings' save bar).
- `OutlinedKey.tsx`: any other key; disabled with its reason. `tall` is 48 high, 44 on a phone. `quiet` is a quiet key on a tinted bar with a thin rule over and under it (the player card's act row and Close). `low` is a key in a head, 34 high on the desk (Compare's Change); `autoFocus` takes focus as it is drawn. `className`, where a page's row sets its size.
- `PickerKey.tsx`: a list's Sort or Team: its name small over what is chosen, a caret at its end (Transfers, Pick your squad).
- `BackKey.tsx`: `‹ Back` at the top left, to the page that opened this one; `PageFrame` draws it on every page the top bar doesn't hold, Series in its own head.
- `QuietKey.tsx`: the quiet key: an ink plus, cross or `↺` on the ground's tint between two thin rules, 40 wide, 44 each way on a phone: `slot` beside a slot's price (`×`), `row` at a list row's end (`+`). Without `onClick` it is the mark alone, inside a part that is the key.
- `LeaveGuard.tsx`: `Leave without saving?` when a page with changes not saved is left; the browser's own question on a reload or a closed tab.

## display/

What shows a fact: tags, tables, lists, crests, states.

- `Tag.tsx`: a tag: plain, `Live` filled, `Not final` dashed (filled as a `chip`); `LiveTag`, `NotFinalTag` and `FinalTag` (Final or Not final) say the states one way everywhere; `LiveMark` is Points' live mark, a dot and `Live` on the dark chip, or `bare` after a figure; `chip` is the state under a head figure, small capitals, filled (Series' and the profile's heads, Following's weeks).
- `Deadline.tsx`: `Deadline Wed 7:45am` in your time, and the countdown.
- `CountdownFigures.tsx`: a countdown drawn large, one way everywhere: each figure with its unit small after it (`3d 19h 35m`), the words for a reader alone.
- `Time.tsx`: your time alone, with no zone (`Sat 10:00pm`); the head over a column of them (`YOUR_TIME`).
- `Yours.tsx`: says a player is yours to a screen reader; what shows it is `.yours` (base.css) or a table's `selected` row: a left bar and a lifted ground, never a dot.
- `Logo.tsx`: Flol's logo, fixed artwork, in the page's ink: 24 high, 17 on a phone (the top bar; `approved/logo/`).
- `RegionBadge.tsx`: a region's small badge, fixed artwork: the LCK's star, the LEC's shield (the top bar's switcher).
- `FactMark.tsx`: a fact's 20px mark before its word: Star's gold star, Flop's red falling line, Most bought's and Most sold's ringed plus and minus, Killer's crossed swords in `--ink` (plate.md, A fact's mark).
- `RowPlayer.tsx`: a player named in a row: his team's bar and code, then his name (`T1 Faker`); with `go` the row is his link.
- `Hint.tsx`: a word's hover (spec/12, Words): one short line on hover, or on tap on the phone; the words-alone lines (`HINTS`) and C's (`captainHint`).
- `Table.tsx`: 40px rows, figures right, long names truncated with their full text, a sorted head, column groups, a rule above a row starting a group (`ruleAbove`), a row's `›` (`open`), or the whole row opening by the link in its cells (`open={{ wholeRow: true }}`); sticky head and name column for the wide table. A page that draws a table its own way passes its class as `own`, which turns the part's rows, padding, rules and hover off; it can leave out the head row, span a head, choose a row (`onRow`) and add a row under one (`rowBelow`).
- `PointsTile.tsx`: a player's points from a game or, `series`, a series, on the lit fill, in his week on Points and both full cards; `off`, points that don't count, with no tile.
- `ResultSquare.tsx`: a win or a loss on the player card, the coach card, Points' small card and, `small`, Standings' last five: `W` on green or `L` on red (plate.md, Colour); `SeriesSquare`, a finished series', none on a live or level one; `SeriesOutcome`, that square then the score.
- `SeriesResult.tsx`: a series' score with its state, or its time before it starts.
- `SeriesStrip.tsx`: a full card's series strip: the last 3 with his points, a finished one's `SeriesSquare` before them, the next 3 with their length written out, two halves under their heads.
- `States.tsx`: `Loading` (fill bars), `Empty` (a mark where drawn, a title, one line), `ErrorState` (the warning mark, a title, one line, `Try again ›`); `wholePage`, its title is the page's h1.
- `WarnMark.tsx`: the warning triangle in `--down` every error carries, before a field's line or over a panel's title (plate.md, States).
- `BuffIcon.tsx`: a buff's mark on its own colour by its effect, one way everywhere; `off` greys it once it is played or can't be.
- `BuffCard.tsx`: a buff's row: its icon, its name with what it does as its hover, its state, and Play or Cancel on the quiet tint; an unavailable one can say why; a cell on a phone (icon and name, state, the key across it). Never a count.
- `ProviderMark.tsx`: how an account signs in, Google's or Discord's logo on a small square of its own colour, said by name (Settings); `ProviderLogo` is the logo alone, for a key that names it (the sign-up windows).
- `Crest.tsx`: a team's crest at a measure, from `data/<region>/crests/<code>.svg` (docs/design/approved/crests/, lec-crests/); a dashed round box with the code where none is drawn. One that would sink into its region's ground (`crestOnDisc` in `data/<region>/teams.json`) sits on a pale disc; `onDark`, on a dark block as Live's video, so does one marked `crestOnDark`; `bare` leaves the disc off, for a crest on a tile of its team's colour (Series' head).
- `Flag.tsx`: a country's flag, from `data/flags/<country>.svg`, named on hover: a country league's, and a manager's in league tables and on the profile (spec/16, Flags); a dashed box where none is drawn.
- `Cake.tsx`: a cake after a name in his birthday's gameweek, on every screen (spec/13, Birthday week); nothing otherwise.
- `BirthdayBanner.tsx`: the band across a card's top in its player's or coach's birthday week.
- `TeamBar.tsx`: a small bar of the team's colour (`colour` in `data/<region>/teams.json`) before its code, wherever a list names a team, with an edge that holds a pale one off the LEC's ground.
- `TeamCode.tsx`: a team's bar, then its code, wherever a row names a team; `wide` is Transfers' 6px bar.
- `Kit.tsx`: a team's kit beside its code at a measure, from `data/<region>/shirts/<code>.svg`: either side of a fixture's time.
- `PlayerPhoto.tsx`: a player's media-day portrait credited `Photo: LCK` (`PHOTO_CREDIT`), or his team's crest without one (spec/13).
- `TierCrest.tsx`: Overall's tier crest, crest.js's winged drawing in its tier's colour, Unranked a grey ring, no text on it (spec/08; `approved/tier-crests/`); 24 wide, 48 on Home's head, or 64 (`large`) between the splits.
- `TierTag.tsx`: a table's tier, its small crest and short name (spec/08), and the `Standing` and `SplitStanding` types.
- `Move.tsx`: `PriceMove` (▲ 0.5, a page's class beside it; `asMoney` writes ▲ ₩0.5m) and `RankMove` (▲ 6,904, or a mid grey `—` when it held), the one rank move on every screen; no CSS of its own, base.css draws them.
- `LineMark.tsx`: a scoring line's mark (a drop for first blood, a tower), on its own or on a square of the band's colour; `LineSquare` is that square for a line whose mark is a letter. Series and Rules draw them.
- `ShirtTile.tsx`: a team's shirt on a solid tile of the team's colour, a white line round the shirt, dark where the tile is near white (`takesDarkLine`); `slot` a starter's, `row` the small one, `card` the short player card's square one, `played` a played week's, `face` a side of Compare's head, `wall` and `three` the playoffs pop-up's; what it is given lies over it.
- `CaptainMark.tsx`: the Captain's round gold C, said `Captain`: `tile` on a shirt tile, `short` on a short slot's, `fact` before a fact's word, `series` in the week's series, `state` beside the word; `unread` where words beside it say it. `CaptainState`: Captain as a state, the C then the word (`2nd Captain` with `word`), never a key.
- `PlayerName.tsx`: a player in a line in the new look: his team's bar, the code, his name in the display face (`T1 Faker`), a cake in his birthday's week; `row` drops the bar in a phone's row; `phoneSmall` a step smaller on a phone; with `go` the row is his link.
- `BankFigure.tsx`: what is left in the bank, red on the flat chip once over the budget (Transfers, Pick your squad).
- `Warning.tsx`: a warning in words where the manager is looking: the triangle and yellow words on the dark plate; `small` on a row before he is tried, `figure` round a price past the bank (Transfers).
- `WarningTriangle.tsx`: a player's yellow warning triangle, its mark dark; `sign` in the warning bar's box. Not an error's `WarnMark`.
- `NewsStrip.tsx`: a player's news on the dark plate, the triangle and the words yellow (`Not starting` `Wed`): across a tile's foot, or a tag on a phone; `PlayerNews`, the flag and its note.
- `BuffKey.tsx`: a buff as one key, Transfers': icon, name and `Play` on the band's colour; greyed with why, or on, it is no key and has no Cancel.
- `StarterSlot.tsx`: a starter in the week's lineup: role icon and role, the shirt tile with the C and his news, the team's bar with the code over the name, a line for each series (day, `v`, crest, code); a 78px row on a phone. Pick Team's is `short`: a lower tile, `figures` (his price) under his series; with `onSelect` it is a key, and its `state` after a tap frames it (`tapped`), frames it with the swap mark (`swap`) or lowers it a step (`lowered`); with `benchOrder` it is laid on its side as a thin bench row; on a phone a short row with his price at the right. Points' is the short one with `total`, his week's total in place of his series, his series under it, each with how it ended (his opponents), and `note`, a line under his name (`Didn't play`); with `opens` it is a row that opens on a phone, ending in a small arrow and framed only while open. `action` is a key after the price (the front door's and Transfers' `×`); `brief`, both of his series on one line on a desk with no crest (Transfers); `tag`, words across the tile's foot (`Buying`), `pts`, his season's points, and `note` beside them (Transfers).
- `Opponents.tsx`: who a team plays in a week, the one way every row says it: a line a series, `Wed v DK W 2–0`, run on with a dot on a phone; `RatedWeek`, a week's column of opponents each with its `Difficulty`, 1 to 5.
- `SlotRow.tsx`: the week's lineup, Home's on a desk and every page's on a phone: `SlotRow`, its name on a band over seven equal columns, rows on a phone; `BenchStrip`, the bench's name and its players on one strip under it. The page gives the slots.
- `EmptySlot.tsx`: the short slot with nobody in it, one key (with no `onSelect` it is shut: a thin solid edge, nothing to tap): its role, the dashed place with the role's icon large, what it takes (`Jungle`, `Any role`) and `+`; `inPlay` frames it; with `benchOrder` a thin bench row; a short row on a phone. Transfers' has `sold`, who left it: the whole slot is dashed, one big `+` over its `tag` (`Selling`), then who is going and the worded key that puts him back.
- `RowArrow.tsx`: the small arrow that ends a row on a phone, right where it goes somewhere, down where it opens (`StarterSlot`, Points).
- `SwapMark.tsx`: the swap mark: two arrows in a small square of the frame's colour on each player the tapped one can swap with, said `Can swap`. `SwapIcon` is its two arrows alone, for a key. `AutoSubMark` is the same mark, smaller, on Points' and a manager's page's auto-sub and the starter he replaced.
- `ShortCard.tsx`: the short player card: his shirt on its tile, the team's bar, code and name, crest and role, price and its last move on the chip; ruled rows, each a figure and its rank, the group they are among said once; his last series, each the other side and his points; then a row the page fills (Captain's state or key, `Full card ›`). `CardHeadline` is its headline alone, and with `full` the full card's: his name the page's `h1`, his legal name after his role; `CardFigureRow` is one of its ruled rows, `tall` on the full card.
- `FootPlayer.tsx`: the phone's one row for a tapped player in the window's foot, on the frame's colour: his team's bar, the code over his name, then what the page gives it.
- `BenchRow.tsx`: a bench player's row, on Home and both Rift views: the small shirt tile, his role's icon and his number by his role (`1 · Mid`) over his name, his series dated with their crests; a key with `onTap` (a phone draws `StarterSlot`).
- `WarningBar.tsx`: the dark bar for a starter who may not play, a link: the triangle's box, the shirt tile, the player, his news in yellow, its note and `›`; two lines on a phone.
- `FigureRow.tsx`: a ruled row, its label at the left and a big figure at the right (`Free transfers`).
- `ListRow.tsx`: a ruled list row: a name, its figure, and the move on its chip (`RankMove`), as Home's Leagues; with `go` all of it is a link, ending in `›` on a phone.
- `WeekStatus.tsx`: a week's total with its tags, Average at its left and Highest at its right, a link where that manager has a page (Home, Live, the profile); the page gives its height.
- `Versus.tsx`: whom he plays: `v`, the other side's crest and its code, on both full cards' weeks, History and Fixtures, and in their strip.
- `TeamLine.tsx`: the line under a series' head, each team's colour on its own half, edge to edge of the page: Series and Live.
- `SeriesMirror.tsx`: the week's series by day, each mirrored about its time (code, crest, time, crest, code) and opening its Series page; the time lit on a series with one of your starters, his role icon beside his team with the small C and the triangle on its outer side; no role marks on a phone. Each day stands under a `Strip`. `columns`: a column a day across the page (Pick Team), the last days under the first where they don't all fit; rows by day again on a narrow window. `results`: a week's scores, the sides close about the score and rows closer together (Points). `lost`: the side that lost has its code quiet. `big` (Schedule): a size up, the day's `date` on its strip, `records` beside each code, and the whole row the link. `dated`: Live's, no strips, each row's day at its left and its `note` at its right.
- `OverallLine.tsx`: Overall as one line: the tier crest kept large, `Overall`, the tier, the rank (`48,211th`), its move on the chip; `compact`, under a page's own name, the crest a step smaller (Points); `split`, your rank in the split being played on a second line.

## card/

The full card, a player's or a coach's (`docs/design/approved/player-card/`, `coach-card/`); each screen gives it its keys and tabs.

- `FullCard.tsx`: the head, the act row, the series strip, the tabs, and the rail beside every tab.
- `CardHistory.tsx`: the History tab: a band a week, a row a series, then past seasons; `kda`, a player's own column.
- `CardFixtures.tsx`: the Fixtures tab. `SeasonLines.tsx`: the rail's Season lines. `types.ts`: what they show.

## text/

How figures and money are written.

- `money.ts`: money as the league's sign and m (spec/02): `formatWon` for an amount in won (`shared/money.ts`'s), `formatWonShort` with no `.0` (the playoffs pop-up), `money` for a price held in m, `mToWon` between them.
- `figures.ts`: counts (`shared/figures.ts`'s), places (`2nd`, `2nd of 10 mids`), signed points, `+in / −out`, scores (`2–1`, `W 2–1`, `seriesResult` for a week's series), per-game and one-decimal figures, per cents, `Bo3`, a game (`G2`), a series' title (`Wed · v HLE`) and absence (`—`), written one way everywhere.
- `time.ts`: a moment in the manager's own zone, with its day, as `Time.tsx` draws it; a countdown in words (`3d 19h 35m`) and its figures back from them (`countdownFiguresIn`).

## util/

Helpers with no look of their own.

- `cx.ts`: joins class names.
- `copyText.ts`: `copyText` puts words on the clipboard and says whether it did; `useCopied`, a copy key's last press, `Copied` for a moment.
- `useDialog.ts`: what a box over the page does while open: the page behind inert, focus kept inside and given back, Esc closes it (Modal, SideOver).
- `usePhone.ts`: whether the window is a phone's (`useWrapped`: 1240 or under, its columns wrapped), for what CSS can't say (a section shut to its band, Following's Requests).
- `selectable.ts`: makes a tile or card a key: click, Enter or Space.
- `byFileName.ts`: a folder of drawings keyed by file name (`T1`): the crests, kits and flags.
- `addressTab.ts`: `useAddressTab`, a page's tab kept in the address; a stale or hand-typed one opens the tab the page opens on.
- `saveOutcome.ts`: a save on the server as a page hears of it: saved, or the line saying why not; any failure but a refusal is logged and said.
- `weeks.ts`: a week in the address (`/points/2`, `/price-changes/3`), and the rows that open a week in a table (`weekStarts`).
- `rememberedView.ts`: the view a manager last chose, kept in the browser under `VIEW_KEYS` (Pick Team's two; Transfers has one view and keeps none).
- `signIn.tsx`: `useSignIn`, the sign-in a screen reads: the providers open, signed in or not, Sign in and Sign out; the app fills it from Convex Auth (`src/app/app.tsx`).
- `trail.ts`: which page stood at each step of the visit, so Back passes over steps on the page itself.
- `backToOpener.ts`: `useBackToOpener`, `‹ Back`'s and a card's or Compare's Close back to whichever page opened it; opened from a link, to the page named as `behind` (Compare's first player's card), else Stats.
- `pageHeld.ts`: whether a sheet is open or a change isn't saved (`useHoldPage`, in `useDialog` and `LeaveGuard`), so what opens by itself waits (`useWhenPageFree`).
- `ownOf.ts`: a record's value under a key an address gave, never a word every object holds (`constructor`): a series, a league, a dev state.
- `firstClick.ts`: a key's click that acts once: a double click's second click is dropped, for keys that change under the pointer (Transfers' Sell and Buy, a buff's Play) and for a sheet's dim.
- `online.ts`: `useOnline`, whether the browser has its connection: the offline line and the save keys read it.
- `pressOutside.ts`: `onPressOutside`, closing an open menu on a press outside it.
- `pageLocation.ts`: `usePageLocation`, the address of the page drawn, not of one still on its way; a page reads its own `?` and `#` with it.
- `devState.ts`: `useDevState`, the approved picture's state a screen opens on `?state=` in dev only (`src/app/devStates.ts` lists them).
