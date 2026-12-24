# Settings, in the reskin's look

`settings.html`, from `../../approved/settings/` (its main picture: the Team tab with one unsaved change), spec/12 (Settings), spec/09 and spec/16. A proposal: nothing here is approved. It has had its one fix round (`fixes-3.md`: Every page, Settings).

Shots: `shots/settings-{lck,lec}-{1440,390}.png`, and the phone's first 844px as `shots/settings-{lck,lec}-390-first-screen.png`. The page is shorter than a screen (761 at 1440, 839 on a phone), so each shot is the page's own height.

## What the page holds, and where

- **Top bar**: Home's. None of the eight pages is on; the team's name at the right carries the rule, as Settings opens from it. It shows the saved name (Baron Steal FC), not the typed one.
- **Head**: the page's name. No figure, so no backdrop.
- **Tabs**: Team, Display, Emails, Account, as Schedule's second line. Team is on and carries the dot for its unsaved change.
- **Team name**: a ruled row. A field at the size of the head's second line (20px), a tinted strip with a rule under it, its count (16/20) at its end. This is the one changed field.
- **Favourite team**: T1's crest (48px; 40px on a phone) and name, with the lock line under the label.
- **Country**: its flag (`data/flags/`) and its name, drawn the same way. Locked.
- **Foot**: Riot's notice at the left; Help, Privacy, Terms and the privacy email at the right.
- **Save bar**: Pick Team's, pinned to the window's foot: `1 change: team name`, Save filled, then a rule and Reset. On a phone it is the same bar, one row, 54 high.
- **LEC**: the same page for Baron Steal EU: typed name Baron Steal Europe (18/20), Fnatic. The country is the account's, so the same (spec/16).

## Changed in the fix round

1. Favourite team, locked, is its crest and name alone. The ten tiles, the frame and the lowered nine are gone (rule 23: a locked choice is never framed).
2. The dot after Team stays: the fix list dropped it, then put it back, as the approved README has it (`Team •`).
3. The privacy email is a plain link in the foot, with no dashed box.
4. The team name is a 20px field, 520 wide, no longer a headline. On a phone the count sits under the field's right corner.
5. The save bar is Pick Team's as drawn there: the same height, key, rule and Reset in the same place (the rule at x 912, Reset ending at x 988). Reset is a plain word with no underline.
6. The foot's links are set as every page's now are.

## Left out, and why

- **The hangul banner field and its live preview.** The look has no hangul in the interface, and the field's value and preview are hangul. The spec still has the banner (spec/12, spec/13), so this is Craig's call, not settled here.
- **The hangul beside the title** (설정).
- **The sponsor slot** in the top bar (presented by).
- **The Live dot and the `LCK` nav word**: the top bar is Home's, which has plain Live and Schedule (spec/16).
- No setting about the truck or the lit panel was on the approved page, so none was removed.
- Display, Emails, Account and the Delete sheet are not drawn: the state asked for is the Team tab. The delete key (red, outlined, never filled) is on Account, so it is not on this picture.

## Decided

- **The changed field is the team name.** The approved picture's change was the hangul banner, which is out.
- **The save bar names the change** (`1 change: team name`), as spec/12 asks. Its words are longer than Pick Team's `No changes`, so Save starts at x 243 where Pick Team's starts at x 168; the gap between them is the same.
- **Reset is full ink**, not grey: it can act. Pick Team draws only the grey, off state.
- **Locked reads `Locked since your first gameweek`**, the spec's words (spec/12), with a small padlock. The approved picture has the short tag `Locked`. The spec wins.
- **The team's name is the data's** (`data/<region>/teams.json`): T1, Fnatic. The approved picture has the code, which for T1 is the same.
- **The country has its flag**, as the leagues list draws it. The approved picture has the name alone.
- **The privacy email reads `privacy email`**: Flol has no address yet (the README's placeholder list). The build puts the address there.
- **The field's text is 18px on a phone**, not the phone head's 14px second line: a field under 16px makes an iPhone zoom in.
- **Phone**: a field's name stands over its control; the whole page and Save fit the first 844px.

## Could not do, or could not square

- The panel asked for the label to say whose name it is (Team name · LCK). It is not on the fix list, so it is not done.
- The panel asked what Save does while the phone's keyboard is up. A picture cannot show it; it is for the build.
- The spec keeps the hangul banner; the look bans hangul in the interface. One of them has to give.
- The spec says the lock starts when the first gameweek starts; the README says once the first deadline has passed. I used the spec's words.

## Weakest three

1. **The page is now plain.** With the ten tiles gone there is one crest, one flag and a small field, and the head is bare (no figure, no backdrop). It is correct and quiet; it has the least colour of any page.
2. **It is shorter than a screen.** In a 900-high window about 140px of bare ground sits between the foot and the save bar.
3. **`privacy email` is a stand-in.** As a plain link beside Privacy it reads oddly until the real address is there.
