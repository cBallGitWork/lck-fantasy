# Home page

What a visitor sees at bare flol.gg, on a site that opens both regions: what Flol is, the LCK and the LEC side by side with a key each, how it works, and each league's week ([spec/16](../../../../spec/16-regions.md)). It takes the place of the chooser in [regions/](../regions/README.md). A signed-in manager never sees it.

**Approved:** Craig, 31 Dec 2026, "Yes, build them all", in the reskin's look ([plate.md](../../plate.md)), at 1440 and at 390. The players, points, prices and dates are made up. This binds layout, content, order and words; plate.md how it is drawn.

**Contents:** [Files](#files) · [What binds](#what-binds) · [Controls](#controls) · [Not drawn](#not-drawn) · [Built differently](#built-differently) · [Placeholders](#placeholders)

## Files

| File | Shows |
|---|---|
| `1440.png`, `390.png` | A new visitor |
| `1440-back.png`, `390-back.png` | Back with a squad started in this browser (`?s=back`) |
| `1440-spring.png`, `390-spring.png` | The LEC by invite only (`?s=spring`) |
| `page.js`, `page.css` | The pictures' source, to read values from. The page that held them had every shirt and crest written into it, so it isn't kept. Its version `b` was not chosen |

## What binds

1. **The top**: the logo, and `Log in ›` on the second league's ground.
2. **The title**: `Fantasy LoL Esports`, then `The free League of Legends fantasy game.` and `No sign-up to start.` It is the one page that says what Flol is.
3. **Two leagues that meet on a slant**, 14° off upright, as a draft's two sides do, each on its own ground and backdrop. Each has its badge, name, home (`Korea`, `Europe`), deadline as a day and a date (`Wed 3 Feb 7:45am`), and its own filled key: the two leagues are equal, so there are two.
4. **The strip**: `Week 3 top scorers`, one shirt a role, with the player's own points and no Captain. It leans on the seam's slant; what it holds stands upright.
5. **The hero** is 900 high at 1440, both keys and both strips in it.
6. **How it works**: the example week on the Rift, then `Pick nine`, `Score points` and `Private leagues`, each with a picture made of the game's own parts, and `Full rules ›`. The Captain's total is the same on the Rift and in the second step.
7. **The week's series**: each league's week and its first three, days with dates, then `All LCK series ›` and the league's key again. The leagues meet on the slant once more.
8. **The phone**: the leagues one over the other, each its name, its shirts, then its key, the second cut on a slant along its top. The title is three lines.
9. **Back with a squad started**: `3 picks to go`, the money left and that league's deadline. Its strip is the nine places, a price under each pick and a dashed `+` in each empty one. The seam moves over to give it room. `Finish your LCK squad ›` is the one filled key; the other league's is outlined, `Pick a squad ›`.
10. **By invite only**: an outlined key, `Opens in spring` over `Schedule and stats ›`, and no deadline.

## Controls

- **Pick your LCK squad ›**, **Pick your LEC squad ›**, **Pick a squad ›**: that league's pick-a-team page.
- **Finish your LCK squad ›**: the same page, with the squad kept in this browser.
- **Opens in spring**, **All LCK series ›**: that league's Schedule.
- **Full rules ›**, **Help**, **Privacy**, **Terms**: the first league's pages. **Log in ›**: the log-in sheet.
- A shirt, a crest, the Rift: no action.

## Not drawn

- Before a league's first week has finished nobody has scored: its strip is its ten teams' shirts, `Teams`, with no points.
- All nine picked and not saved: the title is `Save your team`. Over the budget: `₩0.3m over.`
- A squad started in both leagues: the first league's leads, and the other's key reads `Finish squad ›`.
- The LEC's squad started: the seam moves the other way.
- While the server is read, the strips are blank. A league that can't be read keeps its name and its key.
- No week to come: no deadline, and `No series coming up`.

## Built differently

- The Rift's tiles are the landing page's and Points', a code over a name on a desk and a shirt with no colour on a phone, not the picture's.
- Gaps, letter sizes and the backdrops' squares are the theme's own, a few pixels off the picture's.
- The dropped game is greyed with no square and not struck through, as on every page (plate.md, Rules 29).
- MKOI's crest stands on the pale disc it has on this ground everywhere (plate.md, Rules 5).

## Placeholders

- Weeks, deadlines, series, scorers, points and prices are made up.
