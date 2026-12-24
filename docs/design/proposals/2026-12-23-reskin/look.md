# The look, for every page

The reskin's look as the two finished pages hold it: `home.html` (Home) and `pick-team.html` (Pick Team). A new page is drawn by copying from those two, never from memory. Where this page and those two disagree, they win and this page is wrong. Craig, 23 Dec 2026: a solid base to design the other pages from.

## Contents

- [One design, two palettes](#one-design-two-palettes)
- [Type](#type)
- [Parts to copy](#parts-to-copy)
- [Rules](#rules)
- [Never](#never)
- [How a page is made](#how-a-page-is-made)

## One design, two palettes

- Every part is in the same place at the same size in both regions. A region changes the colours and the one backdrop behind a page's head figure (the LCK's brush stroke, the LEC's slanted bands), nothing else.
- Colours are CSS variables named by their job, one block a region, switched by class `lck` or `lec` on `<html>` (`shared.js` sets it; `?r=lec` picks the LEC). Copy both blocks whole from `home.html`.
- The LCK: a violet-black ground, white ink, dawn peach only where you act. The LEC: a blue-to-teal ground, navy ink, orange only where you act.
- A team's colour is used at full strength: a shirt sits on a full tile of its team's colour; a row naming a player starts with a bar of it.
- A rise is green and a fall is red in both regions, set on a flat chip so they keep their contrast.
- Yellow is the warning's and gold the Captain's. The warning is dark with yellow words, never a yellow block (yellow is NAVI's and VIT's).

## Type

- The wide display face (Unbounded) for a page's head figure, its title, section heads, a big total and player names. Everything else in Pretendard.
- Section heads in capitals in the display face; labels small, in capitals, not letter-spaced (the design check fails capitals with tracking); figures tabular.
- Nothing under 12px. A player's name is one size within a set, never shrunk to fit: the layout gives it room.

## Parts to copy

From `home.html`: the top bar (wordmark, eight pages, the LCK / LEC switcher with its badges, the account menu) and the phone's two nav rows; the head (a page's name or the team's name at the left, the head figure on its backdrop at the right); the filled key and the outlined key; a row with a big figure; the warning bar; the starter slot (role icon and role, shirt on a tile of team colour, team bar, code, name, a line per series with its day); the bench row; a section head with its link; a ruled list row; a move chip; the series list mirrored about its time; the Overall line with the tier crest; Riot's notice; the phone's foot bar.

From `pick-team.html`: the starter slot with Form and price; the tapped, can-swap and lowered states; the swap mark; the player card (headline, price and move, the stat rows with rank, last three series, the Captain state, Full card); a buff row with its Play key; the save bar (count of changes, Save team, Reset) pinned to the window's foot; the phone's short player rows and its one-row foot bar.

## Rules

1. A page's one filled key is the thing you came to do. Everything else is outlined or a link.
2. An off key is grey: quiet words, a quiet line, no accent.
3. A frame means tapped or can-act-with, nothing else. After a tap, everything ruled out is lowered, without a shirt turning muddy.
4. A player is written team then name (T1 Faker), with his team's bar; never bare.
5. A crest is 22px or more, or it is not drawn and the bold code stands alone. A crest that sinks into its ground gets a pale disc or keyline.
6. A role icon is 20px or more in full ink.
7. A shirt on a tile of its own colour has a pale edge.
8. A league rank is a plain number in every list and table (2; 1,402; 48,211), as spec/12 (Craig, 17 Nov 2026). An ordinal is only for a rank said on its own (a head figure, 16 pts to 1st, a player's 2nd among 10 mids). A time is a day and a time (Wed 7:45am); a dated line is a date and a time, no day (14 Apr 7:45am). No time zone is shown.
9. Square corners, thin rules, no card round every section. Sections end level across columns; no dead stretch under a column.
10. The page fits its job in the first screen: at 1440 the thing you act on is above 900px; on a phone the first 844px holds it.
11. Phone: nav rows and keys 44 high; a foot bar is one row; long lists become rows, never a table squeezed down.
12. Labels and data only. A screen never explains itself.
13. Yours is marked one way. A whole row that is yours (your row in a league table, your player in a stats table) has the left bar and the lifted ground of Leagues' own row. Your player inside a line (a series row, an events row) is the lit chip of Series. A series you have players in has its time lit, with their role icons beside the team, as Home. No dot, no other mark.
14. Final and Not final are one chip: filled, set by the figure it speaks for, as Home's Final.
15. Kills, deaths and assists are written 3/0/2 under the heads K D A; never three small pictures. A stat has one name on every page: Gold lead at 15, Solo kills, First blood, Deathless, Quadra+ (Quadras and Pentas as two events on Series), Steals. A player's games are written in game order (G1 4 · G2 6). A Captain's sum is written once by his total (12 × 1.5).
16. A manager is named team name first, in bold, then the person's name quiet, as FPL and Leagues.
17. A page's tabs are display capitals with an underline (Schedule's Fixtures row). A filter is a filled segment (Schedule's Groups row). Arrows that step a week are a pair of quiet outlined keys; a frame is never used to say which way is open.
18. A part is the same size in both regions: a row's height never stretches to fill a column.
19. The live mark is a dark chip with a dot and the word Live in ink, once in the head; it is not the act colour. (Its colour is Craig's call.)
20. On a phone the head figure keeps the width and the backdrop, as Home's phone head; it is never shrunk to a stub.
21. One made-up season on every page: Week 3 is final and Week 4's deadline is next, on the dates and series of Schedule's Week 4; a player's price, Form, owned and season total are the same wherever he is shown.
22. Green and red are a rise and a fall and nothing else. Add, remove, sell and the bank are ink: an ink `+` or `×` on the quiet key. In a list of players to pick no row is greyed or lowered: a pick Flol refuses says why in a short line at the top of the list (spec/12, Craig, 26 Nov 2026).
23. A frame means tapped and nothing else is framed: not a counted game, not a locked choice, not an add key.
24. In the LEC, white is the ground of a rise or fall chip and nothing else; small tiles, squares and keys sit on the quiet tint.
25. A series result is plain words in ink (`W 2–1`), with no chip.
26. One list to pick players from, on Transfers and the front door: in the right column at 1440, on the role of the slot in play; filter in words; the team's code at the name's size; both of the week's series; remove under the shirt, never on its corner.
27. One played week, on Points and a manager's profile: points in display type under the name, the head figure bare with Average and Highest beside it, uncounted figures quiet. Points' tile shows the total alone (spec/12, Craig, 27 Nov 2026); the profile keeps each series under the name, as its approved picture.
28. The foot is Riot's notice with Help, Privacy, Terms at its right, on every page. A whole-screen sheet on a phone pins its top row (name, Close). The save bar is Pick Team's. A row of your leagues is 58 high.

## Never

No hangul in the interface (the shirts' printed words are artwork). No sponsors or ads. No line saying what Flol is. No key, legend or explainer sentence. No name or label set vertically or rotated. No map of the Rift redrawn or restyled (it is not used in this look; whether it returns is Craig's call). No lit panel or truck. No invented props: every part is one of the parts above or comes from the page's approved picture.

## How a page is made

Its facts come from its approved picture and README in `../../approved/<page>/` and from the spec: every fact that picture shows stays, and nothing is added. Its layout is free to change to suit this look, as Home's did. It is drawn at 1440 and at 390, in both regions, shot, looked at, and fixed.

Before a fix list is written for a page, its section of `spec/12-pages.md` and its approved README are read again: three fix rounds on 23 and 24 Dec asked for things Craig's spec rules out, and each had to be undone (`fixes-4.md`).
