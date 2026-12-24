# Pick Team: the reskin's second page

The reskin's look carried from Home to Pick Team, to see whether it holds on a working page. The layout rules below are the approved Pick Team's ([approved/pick-team/README.md](../../approved/pick-team/README.md)); only the look changes.

State drawn: Rift view, the evening before Week 4's deadline, Faker tapped, no changes, no buff played. The team is `shared.js`'s, the same as Home's.

## What it must show

1. **Top bar**: as Home's, Pick Team current.
2. **Title line**: Pick Team, Week 4, the deadline in the manager's time (`Wed 7:45am`, the LEC's `Fri 4:45pm`) and the countdown `9h 45m`; `Rift view | Card view`, Rift view on.
3. **The Rift**: square, as big as the first screen allows, at the main column's left. Drawn by `../../approved/pick-team/map.js` (`RIFT_MAP("calm")`), untouched: the Rift is the same in every look. A look may change the frame round it, never the map. Tile places are `SLOT` in `../../approved/pick-team/render.js`: Top level with Flex, Jungle and Mid in their places, Coach under Top, Bot beside Support under Flex.
4. **A tile**: its role, the team's shirt, team code and name, the week's opponents. The Captain's C on Faker. A warning mark and `Not starting` on the Flex (Siwoo, the LEC's Larssen).
5. **Faker tapped**: he is outlined; Bdd, the bench Mid, is the one he can swap with and is outlined another way; the rest are dimmed.
6. **Buffs**, beside the Rift: Bench Boost, Double Captain, Coach Diff, each with its icon, name, `Available` and a `Play` key. No sentence saying what it does.
7. **Bench**, under the buffs: the same tiles, each under its order and role (`1. Mid`, `2. Jungle`).
8. **Save bar**, under the bench: `No changes`, Reset (off), Save team (off, as nothing has changed).
9. **The card**, on the right, for Faker: crest, name, team, role, price `₩11.8m` and its last move `▲ ₩0.2m`; Form `8.4`, Owned `41%`, Season `212`, each with its rank among mids (`2nd`, `1st`, `2nd`; the group said once, `Among 10 mids`); his last 3 series (`v KT 21`, `v GEN 9`, `v HLE 14`); `✓ Captain`; `Full card ›`. The LEC's card is Caps: `€11.6m`, `▲ €0.2m`, `8.1`, `38%`, `198`, `v FNC 18`, `v KC 11`, `v MKOI 15`.
10. **This week's series**, under the card, by day, from `shared.js`.
11. **Foot**: Riot's notice.

On a phone: buffs are one row of three over the Rift; the whole Rift shows on the first screen; the bench sits below it; the save bar is stuck to the foot; the card sits in the page under the bench.

## Rules

- No hangul in the interface (Craig, 23 Dec 2026); the shirts keep theirs. No sponsors. No sentences explaining things.
- A player is written team then name. Crests, shirts, role icons and the Rift are fixed artwork.
- The page's one filled key is Save team, off in this state; `Play` and `Reset` are quieter.
- It is the same site as the look's Home: the same ground, faces, colours by job, top bar and way of setting a player on his team's colour.
- One design, two palettes (Craig, 23 Dec 2026): every part sits in the same place at the same size in both regions, in the same faces and shapes. A region changes the colours by job and nothing a manager has to learn again.
