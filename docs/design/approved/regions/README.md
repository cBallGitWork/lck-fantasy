# Regions

The LCK-or-LEC chooser at bare flol.gg, the region switcher in the top bar, Flol's badge for each region, the LEC's colours and the short sheet that starts a second region ([spec/16](../../../../spec/16-regions.md), issue #375).

**Approved:** Craig, 30 Nov 2026, on the tenth pass: `Approved`. The LEC's colours he picked on 29 Nov 2026. The short sheet: Craig, 30 Nov 2026, `Yes approve`.

| File | Shows |
|---|---|
| `1440.png`, `chooser.html` | The chooser a new visitor saw at flol.gg: replaced by [home-page/](../home-page/README.md) (Craig, 31 Dec 2026) |
| `1440-switcher.png`, `switcher.html` | The switcher's four states: in the LCK, in the LEC, no LEC team yet, a visitor |
| `1440-leagues.png`, `leagues-switcher.html` | The switcher in a full page's top bar (Leagues) |
| `1440-badges.png`, `badges.html` | Both badges at 200, 96, 48, 32 and 20px |
| `1440-sheet.png`, `sheet.html` | The short sheet over the LEC's pick-a-team page, a name typed, no favourite team yet: replaced by [sign-up/](../sign-up/README.md) (Craig, 31 Dec 2026), as are the two below |
| `1440-sheet-open.png`, `sheet.html#open` | The favourite team's list open |
| `1440-sheet-ready.png`, `sheet.html#ready` | Both filled, Save team on |
| `1440-flags.png`, `flags.html` | The flags' four places on one sheet: a league table, the profile, the LEC's player list, the LEC's player pop-up |
| `flags-leagues.html`, `flags-transfers.html`, `flags-card.html` | Each place's source: its page's picture with flags added. `flags-*.png` are the sheet's crops |
| `flags.js` | The picture's flags: `flag(country, width)` gives the SVG |
| `badges.js` | The one drawing: `regionBadge("LCK" \| "LEC", width)` gives the SVG |
| `lec.css` | The LEC's ground and colours, set on `.lec` |
| `lec-shirts.js` | The LEC shirts the sheet's page draws ([lec-shirts/](../lec-shirts/README.md)) |
| `lec-crests.js` | The LEC teams' crests the chooser draws ([lec-crests/](../lec-crests/README.md)) |
| `1440-profile-lck.png`, `profile-top.html` | A two-region manager's profile on the LCK tab (`?v=lck`) |
| `1440-profile-lec.png` | The same profile on the LEC tab (`?v=lec`) |
| `1440-profile-one.png` | A manager who plays the LCK only (`?v=one`) |

**Changed since:** the chooser is replaced by [home-page/](../home-page/README.md), its keys and its lettered badges with it (Craig, 31 Dec 2026). Before that, the chooser's line under LCK reads `Korea`, as the LEC's reads `Europe`, not the picture's `LoL 챔피언스 코리아`: no hangul on any screen (spec/13, Hangul; Craig, 23 Dec 2026). A series' length reads `Best of 3`, not `Bo3` (spec/12; plate.md, Words). Issue #1065. The LCK's filled key is orange, as the LEC's, not the picture's gold (Craig, 30 Dec 2026).

## The profile top

**Approved:** Craig, 30 Nov 2026: `Use your reccs`, after the panel's round. A redraw of the built profile's top in Points', Home's and Leagues' look; it binds the top, and [profile/](../profile/README.md) still binds the tabs below.

- **The banner:** the person (flag, name, Follow key), then a half for each region they play. Each half is drawn in its own region's colours under a 4px rule (LCK blue, LEC teal): the favourite team's crest at 48, the team name, the LCK's hangul in banner gold, then the tier crest at 48, the tier and the Overall rank at 28 with its move.
- **The halves are the tabs:** the shown one is underlined; the other sits on its region's ground with its words in `--mid`, its crests in colour and a `›`. No region badge in a half (badges show on the chooser and switcher only).
- **One region:** one half, the rank at its right.
- **Below:** Points, History, Transfers as [profile/](../profile/README.md), the table with team bars, W/L chips, Star and Flop. Overall shows once, in the banner, so the Leagues panel starts at the country. Cheers and jeers show in both regions (spec/16), with no truck on the LEC side.

## The badges

Flol's own, with none of Riot's or OGN's artwork. Each calls back to its league's first mark (Craig, 29 Nov 2026).

- **LCK:** a white five-point star with a magpie, Korea's bird, cut into its body, over `LCK` in Cinzel capitals with an oversized L and `FLOL · KOREA` beneath. After OGN's Champions Korea star. The cut keeps clear of the star's inner corners, so its five arms stay whole. The magpie has a straight, pointed bill and a white shoulder patch at the back; a white chest reads as a penguin.
- **LEC:** a flat black angular shield with a white rim, `EUROPE` on its top band (never EMEA), `LEC` in white Cinzel, a crimson `FANTASY` ribbon and `FLOL` at the foot. After the EU LCS shield of 2018.
- **Small forms:** the lettering shows above 120px only. At 120px and under the LCK is the star and bird, the LEC a white-capped black shield with the ribbon. At 24px and under the star is plain: a bird that small made it read as a hollow favourites star.
- **Where they show:** the home page at 76px, the small forms, and the switcher's keys at 20px. The lettered forms are on no page since the chooser went (31 Dec 2026). Not beside a page's title (Craig, 30 Nov 2026).

## The ideas it borrows

OGN's Champions Korea star and the EU LCS shield, for the badges. The LEC broadcast's orange and teal, for the LEC's colours. FPL's fixtures list, for `This week`.

## Controls

- A profile's region half: switches the page to that region, its look and address.
- `Follow`, `Following ✓`: as [profile/](../profile/README.md); it follows the person in both regions.
- The switcher's `LCK` and `LEC` keys: go to your team in that region, or to its squad picker if you have none. The region you are in is boxed and underlined. A visitor sees the switcher too. Each has its time left to the deadline under its name, and on a phone no badge ([transfers/](../transfers/README.md), What binds 27; Craig, 1 Jan 2027).
- `Schedule`: the league's own page, under that name in both regions.
- With no team in a region, the bar is short: Stats and Schedule, and your own name in place of a team name, until the team is saved.

## The short sheet

An LCK manager starts the LEC from the switcher, picks nine on the LEC's pick-a-team page and presses Save team. The sheet asks only for a team name and a favourite team: sign-in, country and the 16-or-over tick are on the account. Its picture is now [sign-up/](../sign-up/README.md)'s (Craig, 31 Dec 2026).

- **Team name**: text, 20 characters, with a counter.
- **Favourite team**: the ten, alphabetical, each its crest and code; no default. Under them: `You can't change your favourite team after your first deadline, Sat 4:45pm.`
- **Save team**: off, with the reason beside it (`Pick a favourite team`), until both are filled. On Save team, one cheer: `Baron Steal EU is in. FIGHTING!`, then the LEC's Pick Team with the saved team.
- **Back** and `✕`: close the sheet, back to the squad.
- The page behind is drawn only as the sheet's ground; the LEC's pick-a-team page is the front door's, on the LEC's colours.

## Flags

**Approved:** Craig, 30 Nov 2026: `Yes, save it`. Where a flag shows is his answer the same day (spec/16, Flags).

- **A league table:** the manager's country flag leads the Team · Manager cell, 20px, so the flags line up.
- **The profile:** before the name, as the profile top draws it.
- **The LEC's player list** (Transfers, and Stats' table the same way): the player's nationality flag leads his row, 18px. A coach has none, and his name keeps the flags' gap. The list is 480 wide in the LEC, up from 424, so `Hans Sama` and `BrokenBlade` fit.
- **The LEC's player pop-up:** after his name, 32px, where an LCK player shows his hangul. The pop-up's picture is the old white card: only the flag's place binds.
- A flag is flat, 3:2, with a faint light edge so a black stripe holds on the dark ground. Hovering it names the country, which is also its accessible name.
- One flag a player, the country the LEC lists him under (`BrokenBlade` Germany).
- G2 is black (Craig, 30 Nov 2026: `g2 are black`): its team bar is black with a light edge, so it shows on the dark ground, and its shirt is black where it was red ([lec-shirts/](../lec-shirts/README.md)). The short sheet was corrected with it.
- The four reviewers' fixes taken: Vladi Greek, Korea's trigrams the right way round, Captain for Carry on the pop-up, LEC days Saturday to Monday, the light edge. Not taken: the flag beside the manager's own name (ragged), the list kept at 424 with names cut short, home-nation flags for the UK (not asked for).
- Not drawn: Stats in the LEC, whose picture is still the old look. Nationalities here are made up from memory and are data in the build (#376).

## Placeholders

- Weeks, deadlines, countdowns and series are made up. The LEC's facts are data, checked when the 2027 schedule is out (spec/16).
- `Sponsor` is a made-up slot.
- The profile's managers, teams, ranks and LEC players are made up; the LEC rosters are samples until 2027's are out.
- The sheet's rosters, prices and owned figures are made up, and `Baron Steal EU` and `Sam Carter` are made-up names.
- No phone picture yet: the top bar and the sheet need their own 390 round. The mobile reviewer's notes for it: the sheet rising from the foot with Save team at its foot, and the favourite team as a grid of crests.

## The panel

Two designers' clean-up notes, then ten reviewers on the eighth pass (30 Nov 2026). Taken: the bill straightened, the wordmark recentred, the fake-bold outline dropped, `LEC` cleared of its keyline, `FLOL` matched to `EUROPE`, lettering dropped at small sizes, the small shield redrawn, the plain 20px star, a Flol word on the LCK badge, no badge beside titles. Not taken: a larger star on the chooser (it knocked the two halves out of line), a deadline dot on the other region's key (a new feature), filling the active key in the region's colour.

The short sheet had two panels (30 Nov 2026): four reviewers, then six. Taken: Save team greyed out properly with its reason beside it, a teal focus ring, no badge in the title band, the lock line in the Broadcast voice (never `gameweek`; Craig, 30 Nov 2026), the squad summary line cut, the sheet centred over the page so the page's own Save team is covered. Not taken: dropping `✕` or Back (the first sheet has both), countries in the team list (not specced), a 24-hour clock in the LEC (Craig: one time format for all leagues).

The profile top: seven reviewers (30 Nov 2026). Taken: no V (no vice, #298), the LEC's series as Bo3 with scores (spec/16), Cheers and jeers kept on the LEC (spec/16), Overall shown once, the other half's words dimmed, no badges in the halves, tier crests at 48, `Not in KT's lineup`. Not taken: filled W/L chips (the plate's player card outlines them), the week score as the lead figure (rank is the point).
