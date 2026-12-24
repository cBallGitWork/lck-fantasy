# Settings

The manager's team, display, emails and account, in four tabs (spec/12, Settings), and the sign-up sheet on Save over Pick Team (spec/09, Signing up). Settings opens from the team name at the right of the top bar.

**Contents:** [Files](#files) · [Drawn before the reskin](#drawn-before-the-reskin) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Spec lines owed](#spec-lines-owed) · [Controls](#controls) · [Not drawn](#not-drawn) · [Placeholders](#placeholders)

**Approved:** Craig, 24 Dec 2026, "All pages are right": Settings redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 15 Nov 2026 as the layout and the look; the facts are that picture's unless a rule below says otherwise. The names are the reskin's one made-up dataset (`../shared.js`): one manager in the United Kingdom, Baron Steal FC in the LCK with T1 and Baron Steal EU in the LEC with Fnatic, after their first gameweek has started, so both locks are on; not roster data.

**Earlier:** Craig, 15 Nov 2026: GDPR covered, the page in tabs ("maybe get differen tparts into tabs"), both locks, one Save, the legal text as plain pages. 16 Nov 2026: the Delete sheet names the team in its sentence only. Its brief is [docs/design/proposals/2026-11-16-settings/](../../proposals/2026-11-16-settings/).

## Files

| File | Shows |
|---|---|
| `1440.png`, `page.html` | Team tab at 1440, the LCK: the team name changed and not yet saved, favourite team and country locked |
| `1440-lec.png`, `page.html?r=lec` | The same in the LEC: Baron Steal EU, Fnatic |
| `390.png`, `page.html` | The same on a phone, the LCK, the whole page |
| `390-lec.png`, `page.html?r=lec` | The same on a phone, the LEC |

## Drawn before the reskin

Their facts hold; their look and layout are this picture's when the state is built.

| File | Shows |
|---|---|
| `1440-display.png`, `settings.html#display` | Display tab |
| `1440-emails.png`, `settings.html#emails` | Emails tab |
| `1440-account.png`, `settings.html#account` | Account tab |
| `1440-delete.png`, `settings.html#delete` | The Delete account sheet |
| `1440-signup1.png`, `settings.html#signup1` | Sign-up step 1, over Pick Team |
| `1440-signup2.png`, `settings.html#signup2` | Sign-up step 2, before a team is picked |

## Borrowed

- **FPL**: Team Details apart from the account; a 20-character team name with a counter.
- **Schedule** (approved): the tabs.
- **Pick Team** (approved): the save bar with Save and Reset.
- **Leagues** (approved): the delete sheet's shape.
- **Korean sites**: leaving the service as its own quiet step at the foot of Account.

## What binds

At 1440:

1. **Top bar:** Home's: Flol, the eight pages, the LCK and LEC keys, the team's name with ▾. None of the eight pages is on; the team's name carries the rule, as Settings opens from it. It shows the saved name, not the one being typed.
2. **Head:** the word Settings alone, then a rule the window's width. No figure and no picture behind it.
3. **Tabs:** Team, Display, Emails, Account, one row under the head, in capitals. The one you are on is heavier and has a rule under it; a thin rule runs under the row. A tab with an unsaved change carries a dot after its word (`Team •`).
4. **The Team tab is three rows, in order:** Team name, Favourite team, Country, a thin rule under each. The label is at the left in capitals; the value or control starts on one line 300 to its right. No cards and no boxes.
5. **Team name:** a field 520 wide: a tinted strip with a heavy rule under it, the typed name at its left, the count at its right end (`16/20`).
6. **Favourite team:** the team's crest, 48, then its name as the data has it (`T1`, `Fnatic`). No tile, no frame, no other teams.
7. **Country:** its flag, 3:2 with a thin edge, then its name, the size of the favourite team's. It is the account's, so the same in both regions (spec/16).
8. **A locked field:** under its label, a small padlock and `Locked since your first gameweek` (spec/12). The value itself is not greyed or framed.
9. **Foot:** Riot's notice at the left; Help, Privacy, Terms and the privacy email at the right, as plain words.
10. **Save bar:** pinned to the foot of the window, the window's width, a rule over it. From the left: the count and names of the changes (`1 change: team name`); Save, the page's one filled key; then, far right past a thin upright rule, Reset as a plain word. The bar is Pick Team's.
11. The whole page shows without scrolling at 1440 × 900.

At 390:

12. **Top bar:** Flol, the region keys and the team's name on one line; under it the eight pages as two rows of four. Then the head: Settings and its rule.
13. **Tabs:** the four in one row across the width, the dot kept.
14. **Each field:** its label over its control. The team name's field runs the width, and its count sits under the field's right corner. A locked field's lock line sits between the label and the value. The crest is 40.
15. **Foot:** Help, Privacy, Terms and the privacy email in one row, Riot's notice under them.
16. **Save bar:** pinned to the foot of the screen, one row: the changes on two lines (`1 change:`, `team name`), Save taking the middle, the upright rule, Reset. The three fields and Save show on the first screen.

Changed by the reskin:

- The hangul banner field and its live preview are gone, and the hangul beside the title.
- The sponsor's `presented by` in the top bar is gone. The top bar's `LCK` is `Schedule`, Live has no dot, and the region keys are new.
- `Locked`, a tag beside the value, is now the lock line under the label, in the spec's words.
- The favourite team gains its crest and its name in full; the country gains its flag.
- The save bar was a box under the fields, Reset before Save; it is now pinned to the window's foot, Save before Reset.
- The foot gains Riot's notice and Help; Privacy and Terms lose their `›`.
- The picture's one unsaved change was the hangul banner; it is now the team name.
- The phone is drawn for the first time (rules 12 to 16).

## Spec lines owed

| Spec | The line says | The picture shows |
|---|---|---|
| spec/12, Settings | The Team tab holds the hangul banner text, 20 characters, with a preview (a greyed 배너 when empty); `banner` is in the list of what is public | No banner field and no preview |
| spec/13, Hangul banner | A manager can type a hangul version of their team name | Nowhere on Settings to type it |
| spec/13, sponsors | A `presented by` line in the header | None |

## Controls

- **Team name** (top bar, with ▾): opens Settings and Sign out.
- **LCK, LEC** (top bar): the other region's Settings. The team name and favourite team are the region's; the country is the account's.
- **Tabs**: Team | Display | Emails | Account. A tab with unsaved changes carries a dot (Team •).
- **Team name**: text, 20 characters, with a counter.
- **Favourite team, Country**: the crest or flag and the name, with `Locked since your first gameweek`, once the first gameweek has started; before then, each can be changed.
- **Time zone**: Browser (the zone it reports) or one picked from a list; the next deadline shows in it.
- **Theme**: Device | Light | Dark.
- **Deadline reminder, Weekly recap**: On | Off each, both Off for a new manager. The address they go to is shown.
- **Save bar**: the changes on every tab, Save and Reset. Absent when nothing has changed. It shows on every tab, Account included (spec/12, Craig, 9 Dec 2026).
- **Save**: saves every tab's changes. **Reset**: puts every changed field back.
- **Sign out**: signs out on this device.
- **Download my data**: saves a JSON file at once.
- **Delete account**: opens the sheet: what goes, each private league you made and who it passes to, then Back or Delete account.
- **Help, Privacy, Terms**: Help, and the two text pages ([docs/legal/](../../../legal/)).
- **Sign-up step 1**: Continue with Google or Discord.
- **Sign-up step 2**: team name, favourite team (no default), country (filled in from where the visitor is), the 16+ tick. Save team is grey until a team is picked and the box ticked; the account is made on Save team.

## Not drawn

In this look:

- Display, Emails and Account, the Delete account sheet, and both sign-up steps (the older pictures above).
- The Team tab with nothing changed.
- Favourite team and country before the lock: how each is picked.
- A team name that is empty, only spaces or at 20 characters; Save off.
- The team name's menu open; `Leave without saving?` on Sign out.
- Deleting one region's team and keeping the other (spec/12).

## Placeholders

| What | Issue |
|---|---|
| Sign-in, sign-up, team name, favourite team, country | [#42](https://github.com/cBallGitWork/lck-fantasy/issues/42) |
| Leagues and their ranks | [#38](https://github.com/cBallGitWork/lck-fantasy/issues/38) |
| Gameweeks and the lock's deadline | [#33](https://github.com/cBallGitWork/lck-fantasy/issues/33) |
| Follows | [#90](https://github.com/cBallGitWork/lck-fantasy/issues/90) |
| The privacy email, until Flol has a domain | none |
