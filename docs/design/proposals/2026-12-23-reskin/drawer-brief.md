# For whoever draws a page

You are redrawing one page of Flol (a free fantasy game for the LCK and the LEC, built on FPL's structure) in the reskin's look. The page already has an approved picture in the old look; you keep its facts and give it the new look. You are not inventing a page.

## Where and what

- Work in this folder. Do not commit, push or touch git. Do not edit any existing file; add only `<name>.html`, `<name>-notes.md` and `shots/<name>-*.png`, with the name you were given.
- One self-contained HTML file, as `home.html` is: it loads `shared.js` (region class on `<html>`, `?r=lec`, the helpers `crest(code)`, `shirt(code)`, `roleIcon`, `teamColour`), `../../approved/tier-crests/crest.js` and `../../approved/regions/badges.js` where needed. Read `home.html`'s head and script to see how.

## Read first, in this order

1. `look.md`: the look and its rules. It binds.
2. `home.html` and `pick-team.html` with their shots (`shots/home-lck-1440.png`, `shots/home-lec-1440.png`, `shots/home-lck-390.png`, `shots/pick-team-lck-1440.png`, `shots/pick-team-lec-1440.png`, `shots/pick-team-lck-390.png`): open the shots, then read the code. Copy the palettes (both region blocks, whole), faces, top bar, head, keys, rows, slots, chips and foot bar from them. Do not restyle a part those pages already have.
3. Your page's approved folder (named in your task): its `README.md`, its main picture and each state picture you were told to draw, and its HTML for the data. These give every fact the page holds. The old look in them (the Rift, the navy plates, the old top bar) is what you are replacing.
4. The spec lines named in your task, for what each part means. Where the README and the spec disagree, the spec wins; say so in your notes.

## The page

- Every fact the approved picture shows stays; nothing is added. If the look's rules remove something (hangul, a truck, a lit panel, a sponsor, an explainer line, the Rift), leave it out and list it in your notes.
- The layout is yours: arrange the page to suit this look, with the thing the manager came to do in the first screen and the page's one filled key on it. Where the old picture set players on the Rift, set them as a row of slots, as `pick-team.html` does.
- The LCK data is the approved picture's. For the LEC make a matching set from the LEC's teams and the players in `shared.js` and `pick-team.html` (same shape, different names and figures; prices in €, the LCK's in ₩).
- Draw the state you were given. Draw it at 1440 and at 390, in both regions.
- On a phone a table becomes rows: pick the three or four figures that matter for a row and let the rest go behind a tap; never squeeze a wide table down, never turn text on its side.

## Shooting

Headless Chrome, with the program path written out in full each time (a shell variable for the program is blocked):

`"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars --window-size=1440,<height> --virtual-time-budget=6000 --screenshot=<absolute png> "file://<absolute html>"` (add `?r=lec` for the LEC; size the height to the page).

Headless Chrome will not lay out under 500 wide. For the phone, make a frame page in `/private/tmp/claude-501/s/190781726722/scratchpad/look-<name>/` that holds your page in a 390-wide iframe (`/private/tmp/claude-501/s/190781726722/scratchpad/look-home/` has one to copy) and shoot that.

Save `shots/<name>-lck-1440.png`, `<name>-lec-1440.png`, `<name>-lck-390.png`, `<name>-lec-390.png`.

## Checking

Open every shot with the Read tool and fix what you see, at least three rounds. Crop and enlarge the small parts to check they read. Before you finish, each of these must be true:

- Nothing overlaps, is cut off or scrolls sideways; the fonts loaded.
- Both regions hold up: every part in the same place at the same size, all text at 4.5:1 or better on both grounds.
- Beside `shots/home-lck-1440.png` it is plainly a page of the same product.
- Every fact of the approved picture is on it, and nothing else.
- Every rule in `look.md` holds: check the list one by one.
- Columns end level, with no dead stretch.

## Notes and report

Write `<name>-notes.md`: what the page holds and where; each thing you left out and why; each thing you decided; anything in the spec or README you could not square; your three weakest things. Then report in under 120 words: what you drew, your calls, your weakest things, the files.
