# Settings

The manager's team, time zone and account, on one page (spec/12, Settings). It opens from the team name at the right of the top bar. The sign-up windows are in [sign-up/](../sign-up/README.md).

**Contents:** [Files](#files) · [Drawn before](#drawn-before) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Controls](#controls) · [Placeholders](#placeholders)

**Approved:** Craig, 2 Jan 2027, "yes" to building it as pictured: one page with no tabs, your team on its favourite team's colour. It replaces the picture of 24 Dec 2026, four tabs, as the layout and the look. The pictures are of the built page, on made-up data: Baron Steal FC, 187 points, with T1 in the LCK and Fnatic in the LEC; not roster data.

**Earlier:** Craig, 15 Nov 2026: GDPR covered, the page in tabs ("maybe get differen tparts into tabs"), both locks, one Save, the legal text as plain pages. 16 Nov 2026: the Delete sheet names the team in its sentence only. Its brief is [docs/design/proposals/2026-11-16-settings/](../../proposals/2026-11-16-settings/).

## Files

| File | Shows |
|---|---|
| `1440.png`, `1440-lec.png` | The team name changed and not yet saved, favourite team and country locked; the LCK and the LEC |
| `390.png`, `390-lec.png` | The same on a phone |
| `1440-open.png`, `390-open.png` | A new team before its first deadline, the LEC: both still to choose |
| `1440-delete.png`, `390-delete.png` | The Delete account sheet, with a team in both regions |
| `1440-no-team.png`, `390-no-team.png` | Signed in with no team. Its top bar is the made-up page's, signed out: the built one says Settings where Log in is |
| `1440-emails-on.png` | The Emails section, as once Flol sends them: placed by the build, not yet shown to Craig |

## Drawn before

| File | Shows |
|---|---|
| `page.html` | The source of the picture of 24 Dec 2026, its Team tab |
| `settings.html` | The source of the picture of 15 Nov 2026, its four tabs, and sign-up, replaced by [sign-up/](../sign-up/README.md) |

## Borrowed

- **FPL**: Team Details apart from the account; a 20-character team name with a counter.
- **Sign-up** (approved): the team's head, the white name box, the ten crests.
- **Pick Team** (approved): the save bar with Save and Reset.
- **Leagues** (approved): the delete sheet's shape.
- **Korean sites**: leaving the service as its own quiet step at the page's foot.

## What binds

At 1440:

1. **Top bar:** none of the eight pages is on; the team's name carries the rule, as Settings opens from it. It shows the saved name, not the one being typed.
2. **Head:** the word Settings alone, then a rule the window's width.
3. **Your team:** a band, `Your LCK team`, with an eye and `Public profile ›` at its right. Under it a head in the favourite team's colour, 184 high, its crest 136 on the dark slanted block.
4. **On the head:** `Team name` and the count (`16/20`) over a white box with the name in it; at the right the team's points, then the favourite team's name and the country with its flag, each with a padlock once locked. Nothing is greyed.
5. **Before a lock:** the choice is under the head, not on it: its name, a padlock and the time it locks, then the ten crests, or the country's list as wide as the time zone's. One can be locked and the other open.
6. **Time zone** and **Account**, side by side, each on a band. The time zone's list, then the next deadline in it. The account's provider, email and Sign out; then Download my data.
7. **The delete keys** last, at the right, well apart: this region's team, for a manager with one in the other region too, then the account.
8. **Save bar:** pinned to the foot of the window, a rule over it: the changes, Save, then past a thin upright rule, Reset. Absent when nothing has changed.
9. **The Delete sheet:** what goes, a row each, its detail at the right; then Back and the delete key edged in red.
10. **No team:** the Account band and Delete account alone.

Under 1000: one column; the points and what is locked go under the name.

At 390:

11. **Your team** runs edge to edge: the crest 72, the points at the left under the name, what is locked at the right. On the smallest phone the eye gives way to the words beside it.
12. **The crests** are two rows of five. The delete keys are the page's width, one under the other.
13. **The Delete sheet's** details are under their rows' names.

Not on the page: the theme, until Light has its colours; emails, until Flol sends them, when they take a section of their own under the time zone and the account.

## Controls

- **Team name** (top bar, with ▾): opens My profile, your own page in this region, first (Craig, 31 Dec 2026, "i dont see any easy way to find my own profile page"), then Settings and Help. The page you are on is bold. A long name is cut, never its ▾.
- **LCK, LEC** (top bar): the other region's Settings. The team name and favourite team are the region's; the country is the account's.
- **Public profile**: your own page, as others see it.
- **Team name**: text, 20 characters, with a counter. A long name steps down in size so all of it shows.
- **Favourite team, Country**: a tap on a crest, a pick from the list, until each locks.
- **Time zone**: Browser (the zone it reports) or one picked from a list; the next deadline shows in it.
- **Save**: saves every change. **Reset**: puts every changed field back.
- **Sign out**: signs out on this device; with changes unsaved it asks first.
- **Download my data**: saves a JSON file at once.
- **Delete account**, **Delete LCK team**: open the sheet: what goes, each private league you made and who it passes to, then Back or the delete key.
- **Help, Privacy, Terms**: Help, and the two text pages ([docs/legal/](../../../legal/)).

## Placeholders

| What | Issue |
|---|---|
| Sign-in, sign-up, team name, favourite team, country | [#42](https://github.com/cBallGitWork/lck-fantasy/issues/42) |
| Leagues and their ranks | [#38](https://github.com/cBallGitWork/lck-fantasy/issues/38) |
| Gameweeks and the lock's deadline | [#33](https://github.com/cBallGitWork/lck-fantasy/issues/33) |
| Follows | [#90](https://github.com/cBallGitWork/lck-fantasy/issues/90) |
| The privacy email, until Flol has a domain | none |
