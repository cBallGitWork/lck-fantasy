# src/parts

**Contents:** [frame/](#frame) · [controls/](#controls) · [display/](#display) · [text/](#text) · [util/](#util)

Parts shared by two or more screens, each drawn one way everywhere (`docs/design/plate.md`, Parts and States). Each has its own CSS file, using theme tokens only. Import them from `src/parts` (`index.ts`), never from a folder inside it. The server (`convex/`) never imports `src/`: what both share is in `shared/`. Parts never import `src/rift`; the Rift builds on the parts.

- `words.ts`: the shared parts' words, named once; a figure's format stays in `text/figures.ts`.

## frame/

The page's frame and its sections.

- `AppFrame.tsx`: the app's frame: the page's title, its one live region, and where focus goes when the page changes (`pageFocus.ts`).
- `TopBar.tsx`: the top bar: Flol, the eight items with `active`, the sponsor, the account menu; a visitor's only Stats, LCK and `Log in ›`.
- `PageFrame.tsx`: the top bar, then the main column and the 360px side column; the foot, Riot's notice (`RIOT_NOTICE`).
- `Columns.tsx`: the frame's two columns (main, then the 360px side) for a page whose head runs full width above them.
- `PageHead.tsx`: title and hangul, ‹ week ›, the key figure, its tags, up to three figures, a link, and what else stands on the title's line; its CSS holds the squad pages' week, deadline and views there.
- `Panel.tsx`: a panel: `--paper`, a 1px `--line` round it, a 2px `--text` rule on top, its title 16/700, contents 16 in; `flush` runs them edge to edge under a 48px band that holds more than words; `titleAs="div"` makes that band a row, not a heading; `panel__rows`, a table's ruled 40px rows edge to edge.
- `SectionHead.tsx`: a main-column section's head: 2px `--text` rule, 16px bold title, its note in mid grey.
- `SideSection.tsx`: a side column section: 2px rule, 16px title, its count or state.
- `SponsorNote.tsx`: `All sponsors are made up.`
- `SideSponsor.tsx`: the side column's sponsor slot, then `SponsorNote`, on every side column that shows one.
- `NeedsTeam.tsx`: a page only a manager with a team has (Home, Pick Team, Transfers, Points, Live, Perfect game): anyone else goes to the pick-a-team page; the loading bars until the server says; `SeasonOver`, a squad page once every deadline has passed.
- `NoSuchPage.tsx`: an address that names nothing: the page's frame, one line and at most one link on (`No such player`, `Stats ›`).
- `Placeholder.tsx`: a dashed box with one word (sponsor, photo).

## controls/

Keys, links, tabs, sheets and fields.

- `WeekArrow.tsx`: `WeekStep`, `‹ Week 3 ›` on every page that steps through weeks; each `WeekArrow` a 32px key, a link or a button, disabled where there is no week that way.
- `ViewToggle.tsx`: butted keys, the chosen one on paper (`Rift view | Card view`).
- `Tabs.tsx`: a page's or a card's sections, the chosen one underlined, as a tab list, each known by its id and showing its `nameOf` word; `TabPanel`, the chosen one's section.
- `ArrowLink.tsx`: a link ending `›` (`go`), or `↗` leaving Flol (`out`).
- `GoLink.tsx`: a link inside Flol through the router, typed by `src/paths.ts` (`Go`).
- `Menu.tsx`: a key that opens a list of links and actions (a league's Admin menu; the account menu once its items are settled).
- `Modal.tsx`: a card (1056) or sheet (544) over a dimmed page; ✕, Esc, focus kept inside. A sheet shows its title.
- `Field.tsx`: a form field: label above, 40px, an error line under.
- `Select.tsx`: a choice from a list, 40px, edged, with its words before a choice (`Choose a team`); `plainOptions`, options that are their own words.
- `Toast.tsx`: a short message at the foot of the page that goes by itself after `TOAST_MS` (`Kingen added`, `Max 2 from T1`); `useToast`, a page's own.
- `SheetKeys.tsx`: a sheet's foot: `Back`, a text link, then its main action (a league's Leave, Following's Block).
- `MainAction.tsx`: the screen's one filled key; disabled with its reason.
- `OutlinedKey.tsx`: any other key; disabled with its reason.
- `LeaveGuard.tsx`: `Leave without saving?` when a page with changes not saved is left; the browser's own question on a reload or a closed tab.

## display/

What shows a fact: tags, tables, lists, crests, states.

- `Tag.tsx`: a tag: plain, `Live` filled, `Not final` dashed; `LiveTag`, `NotFinalTag` and `FinalTag` (Final or Not final) say the states one way everywhere.
- `Deadline.tsx`: `Deadline Wed 7:45am` in your time, and the countdown.
- `Time.tsx`: your time alone, with no zone (`Sat 10:00pm`); the head over a column of them (`YOUR_TIME`).
- `MeDot.tsx`: your player's dot.
- `FactMark.tsx`: a fact's 20px mark before its word: Star's gold star, Flop's red falling line, Most bought's and Most sold's ringed plus and minus, Killer's crossed swords in `--text` (plate.md, A fact's mark).
- `RowPlayer.tsx`: a player named in a row: his team's bar and code, then his name (`T1 Faker`).
- `Hint.tsx`: a word's hover (spec/12, Words): one short line on hover, or on tap on the phone; the words-alone lines (`HINTS`) and C's (`captainHint`).
- `Table.tsx`: 40px rows, figures right, long names truncated with their full text, a sorted head, column groups, a rule above a row starting a group (`ruleAbove`), a row's `›` (`open`); sticky head and name column for the wide table. A page that draws a table its own way passes its class as `own`, which turns the part's rows, padding, rules and hover off; it can leave out the head row, span a head, choose a row (`onRow`) and add a row under one (`rowBelow`).
- `SeriesList.tsx`: the week's series: day, teams, then score and state, or the time.
- `SeriesPanel.tsx`: the week's series panel, one part on Points and Home: its title on the band, then each series in a ruled row with both teams' bars, its result, `Live` with the score, or its time.
- `SeriesStrip.tsx`: a card's series strip: the last 3 with points (`Live` while live), a 2px `--text` rule, the next 3 with `Bo3`, the first in `--text` (player card, coach card).
- `States.tsx`: `Loading` (fill bars), `Empty` (a mark where drawn, a title, one line), `ErrorState` (the warning mark, a title, one line, `Try again ›`); `wholePage`, its title is the page's h1.
- `WarnMark.tsx`: the warning triangle in `--down` every error carries, before a field's line or over a panel's title (plate.md, States).
- `BuffIcon.tsx`: a buff's gold icon by its effect, one way everywhere: its buff card on Pick Team, Home's Deadline panel.
- `BuffCard.tsx`: a buff: its gold icon, its name with what it does as its hover, its state, and Play or Cancel. Never a count.
- `ProviderMark.tsx`: the sign-in provider's mark, `G` or `D` (Settings, the sign-up sheet).
- `Crest.tsx`: a team's crest at a measure, from `data/<region>/crests/<code>.svg` (docs/design/approved/crests/, lec-crests/); a dashed round box with the code where none is drawn.
- `Flag.tsx`: a country's flag, from `data/flags/<country>.svg`, named on hover: a country league's, and a manager's in league tables and on the profile (spec/16, Flags); a dashed box where none is drawn.
- `Cake.tsx`: a cake after a name in his birthday's gameweek, on every screen (spec/13, Birthday week); nothing otherwise.
- `BirthdayBanner.tsx`: the band across a card's top in its player's or coach's birthday week.
- `TeamBar.tsx`: a small bar of a team's own kit colour before its code, wherever a list names a team; the first kit colour that shows on the ground (`data/<region>/teams.json`).
- `Hangul.tsx`: a name's hangul beside it, read out as Korean; nothing in the LEC (spec/16).
- `HangulBanner.tsx`: a team name in hangul as a banner in the favourite team's colours: Home's head and the profile's top (spec/13); nothing in the LEC.
- `TeamCode.tsx`: a team's bar, then its code, wherever a row names a team; `wide` is Transfers' 6px bar.
- `Kit.tsx`: a team's kit beside its code at a measure, from `data/<region>/shirts/<code>.svg`: either side of a fixture's time.
- `PlayerPhoto.tsx`: a player's media-day portrait credited `Photo: LCK` (`PHOTO_CREDIT`), or his team's crest without one (spec/13).
- `TierCrest.tsx`: Overall's tier crest, crest.js's winged drawing in its tier's colour, Unranked a grey ring, no text on it (spec/08; `approved/tier-crests/`); 24 wide, or 48 on Home's head.
- `TierMark.tsx`: a manager's tier, its crest and name, one way on Home, Points, the profile and the Overall table (spec/08).
- `Led.tsx`: a cheer's or jeer's line on its dotted LED panel, in capitals, drawn as Home's; `big` for the picker's preview; `TruckHire`, the credit under one received; the kinds' words and `Cheer or jeer`, the key.
- `Move.tsx`: `PriceMove` (▲ 0.5, a page's class beside it) and `RankMove` (▲ 6,904, or a mid grey `—` when it held), the one rank move on every screen; no CSS of its own, base.css draws them.

## text/

How figures and money are written.

- `money.ts`: money as the league's sign and m (spec/02): `formatWon` for an amount in won (`shared/money.ts`'s), `money` for a price held in m, `mToWon` between them.
- `figures.ts`: counts (`shared/figures.ts`'s), places (`2nd`, `2nd of 10 mids`), signed points, `+in / −out`, scores (`2–1`, `W 2–1`, `seriesResult` for a week's series), per-game and one-decimal figures, per cents, `Bo3`, a game (`G2`), a series' title (`Wed · v HLE`) and absence (`—`), written one way everywhere.
- `time.ts`: a moment in the manager's own zone, with its day, as `Time.tsx` draws it.

## util/

Helpers with no look of their own.

- `cx.ts`: joins class names.
- `selectable.ts`: makes a tile or card a key: click, Enter or Space.
- `byFileName.ts`: a folder of drawings keyed by file name (`T1`): the crests, kits and flags.
- `weeks.ts`: a week in the address (`/points/2`, `/perfect-game/3`), and the rows that open a week in a table (`weekStarts`).
- `rememberedView.ts`: the view a manager last chose, kept in the browser under `VIEW_KEYS` (Pick Team, Points and Perfect game share one; Transfers its own).
- `signIn.tsx`: `useSignIn`, the sign-in a screen reads: the providers open, signed in or not, Sign in and Sign out; the app fills it from Convex Auth (`src/app/app.tsx`).
- `backToOpener.ts`: `useBackToOpener`, a card's or Compare's ✕ back to whichever page opened it; opened from a link, to the page named as `behind` (Compare's first player's card), else Stats.
- `ownOf.ts`: a record's value under a key an address gave, never a word every object holds (`constructor`): a series, a league, a dev state.
- `firstClick.ts`: a key's click that acts once: a double click's second click is dropped, for keys that change under the pointer (Transfers' Sell and Buy, a buff's Play) and for a sheet's dim.
- `online.ts`: `useOnline`, whether the browser has its connection: the offline line and the save keys read it.
- `pressOutside.ts`: `onPressOutside`, closing an open menu on a press outside it.
- `devState.ts`: `useDevState`, the approved picture's state a screen opens on `?state=` in dev only (`src/app/devStates.ts` lists them).
