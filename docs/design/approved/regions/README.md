# Regions

The LCK-or-LEC chooser at bare flol.gg, the region switcher in the top bar, Flol's badge for each region and the LEC's colours ([spec/16](../../../../spec/16-regions.md), issue #375).

**Approved:** Craig, 30 Nov 2026, on the tenth pass: `Approved`. The LEC's colours he picked on 29 Nov 2026.

| File | Shows |
|---|---|
| `1440.png`, `chooser.html` | The chooser a new visitor sees at flol.gg |
| `1440-switcher.png`, `switcher.html` | The switcher's four states: in the LCK, in the LEC, no LEC team yet, a visitor |
| `1440-leagues.png`, `leagues-switcher.html` | The switcher in a full page's top bar (Leagues) |
| `1440-badges.png`, `badges.html` | Both badges at 200, 96, 48, 32 and 20px |
| `badges.js` | The one drawing: `regionBadge("LCK" \| "LEC", width)` gives the SVG |
| `lec.css` | The LEC's ground and colours, set on `.lec` |
| `lec-crests.js` | The LEC teams' crests the chooser draws ([lec-crests/](../lec-crests/README.md)) |

## The badges

Flol's own, with none of Riot's or OGN's artwork. Each calls back to its league's first mark (Craig, 29 Nov 2026).

- **LCK:** a white five-point star with a magpie, Korea's bird, cut into its body, over `LCK` in Cinzel capitals with an oversized L and `FLOL · KOREA` beneath. After OGN's Champions Korea star. The cut keeps clear of the star's inner corners, so its five arms stay whole. The magpie has a straight, pointed bill and a white shoulder patch at the back; a white chest reads as a penguin.
- **LEC:** a flat black angular shield with a white rim, `EUROPE` on its top band (never EMEA), `LEC` in white Cinzel, a crimson `FANTASY` ribbon and `FLOL` at the foot. After the EU LCS shield of 2018.
- **Small forms:** the lettering shows above 120px only. At 120px and under the LCK is the star and bird, the LEC a white-capped black shield with the ribbon. At 24px and under the star is plain: a bird that small made it read as a hollow favourites star.
- **Where they show:** the chooser at 176px and the switcher's keys at 20px. Not beside a page's title (Craig, 30 Nov 2026).

## The ideas it borrows

OGN's Champions Korea star and the EU LCS shield, for the badges. The LEC broadcast's orange and teal, for the LEC's colours. FPL's fixtures list, for `This week`.

## Controls

- `Pick an LCK team`, `Pick an LEC team`: open that region's squad picker. Both stay filled, gold and orange.
- A team's crest on the chooser: no action.
- `All series ›`: opens that region's Schedule.
- The switcher's `LCK` and `LEC` keys: go to your team in that region, or to its squad picker if you have none. The region you are in is boxed and underlined. A visitor sees the switcher too.
- `Schedule`: the league's own page, under that name in both regions.
- With no team in a region, the bar is short: Stats and Schedule, and your own name in place of a team name, until the team is saved.

## Placeholders

- Weeks, deadlines, countdowns and series are made up. The LEC's facts are data, checked when the 2027 schedule is out (spec/16).
- `Sponsor` is a made-up slot.
- No phone picture yet: the chooser's two halves, its row of ten crests and the top bar need their own 390 round.

## Still to draw in this round

The second-region short sheet, the two-region profile top and the flags.

## The panel

Two designers' clean-up notes, then ten reviewers on the eighth pass (30 Nov 2026). Taken: the bill straightened, the wordmark recentred, the fake-bold outline dropped, `LEC` cleared of its keyline, `FLOL` matched to `EUROPE`, lettering dropped at small sizes, the small shield redrawn, the plain 20px star, a Flol word on the LCK badge, no badge beside titles. Not taken: a larger star on the chooser (it knocked the two halves out of line), a deadline dot on the other region's key (a new feature), filling the active key in the region's colour.
