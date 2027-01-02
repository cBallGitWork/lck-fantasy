# The sign-up windows

What opens on Save team over [Pick your squad](../front-door/README.md): sign in, then name the team ([spec/09](../../../../spec/09-onboarding.md#signing-up)). With them, the short window for a second region's team ([spec/16](../../../../spec/16-regions.md#one-account-two-regions)), Log in, and Got a team?, which a manager's own page opens to a visitor.

**Approved:** Craig, 31 Dec 2026. He had said of the plain form that was there, "example this is so boring too". These were drawn in the look of [plate.md](../../plate.md); asked whether to build them as pictured, he said "Yes, open and build". The squads, names and dates are made up. This binds layout, content and order; plate.md how it is drawn. It replaces the sign-up steps in [settings/](../settings/README.md) and the short sheet in [regions/](../regions/README.md).

**Changed by Craig, 1 Jan 2027**, "Yes, open and build", after eight testers signed up and played a week: the team's name is typed in a white box (3). `1440-name.png` and `390-name.png` show it.

Each at 1440 and 390:

| File | Shows |
|---|---|
| `1440-1.png`, `1440-1-lec.png` | Step 1, in the LCK and the LEC |
| `1440-2.png`, `1440-2-lec.png` | Step 2, all in |
| `1440-2-long.png` | Step 2: the longest name, and DK, the palest team |
| `1440-2-none.png` | Step 2: no name and no favourite team yet |
| `1440-second-lec.png` | The short window: a second team, in the LEC |
| `1440-name.png` | Step 2: the name's white box, 1 Jan 2027 |
| `1440-login.png` | Log in |
| `1440-got.png` | Got a team? |

`page.js` and `page.css` drew them, over the home page's styles and the site's own shirts and crests.

## What binds

1. **The box:** the Poster's ([plate.md](../../plate.md), States): 1,040 wide on a dimmed page, a heavy ink edge; on a phone the whole screen, no edge.
2. **Head:** the favourite team's colour the whole width, its crest on a dark block at the left cut on a slant. It changes as another team is pressed. No team chosen: the region's backdrop, no crest. `1 of 2` or `2 of 2` and ✕ top right.
3. **Title:** `Save your team`, `Log in`, `Got a team?` in the display face. On step 2 and the short window the team's name is there instead, typed into a white box with a dark edge, 44 high or more, `Your team` over it, `Team name` and the count under it. A longer name is smaller, and is never cut.
4. **The nine just picked,** edge to edge under the head: shirt on team colour, then team, place and name on the plate; the bench two a step apart. On a phone, step 1 alone has them, five over four.
5. **Sign-in keys:** Google's white with its mark, Discord's blue with its mark, the same size side by side; one over the other on a phone. Under them `No password is stored.`, Privacy and Terms.
6. **Favourite team:** ten crests with their codes, in one row; two rows of five on a phone. The chosen one is on white, edged in its colour.
7. **Country:** a menu on the strip with a heavy rule under it, filled in, and when both lock beside it.
8. **Foot,** always on screen: the 16+ tick, then why Save team is off, Back, and Save team, the one filled key. What is between head and foot scrolls where the window is short.
9. **Got a team?:** Log in outlined, Pick a team filled.

## Controls

- **Continue with Google, Continue with Discord**: off to sign in; both are off and grey while the browser leaves.
- **Privacy, Terms**: each in a new tab, so nothing typed is lost.
- **A crest**: chooses that team.
- **Save team**: off until the name, the team, the country and the tick are in. Beside it, `Name your team`, then `Pick a favourite team`.
- **Back**: step 1; on the short window, the squad. **✕**, **Esc**, and on a phone the browser's own Back: the squad, its picks kept.

## Not drawn

- A sign-in that failed: its line stands over the two keys.
- Between 600 and 1,000 wide: the teams in two rows, the foot's keys under the tick.
- A window too short for the tall head: the head is lower.
