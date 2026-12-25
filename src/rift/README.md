# src/rift

The Rift: the map, the tiles, the shirts, the role icons and the bench. Import them from `src/rift` (`index.ts`). The Rift builds on `src/parts`, through its `index.ts`; parts never import the Rift.

- `RiftMap.tsx`: Summoner's Rift from the game's own minimap, as the approved picture draws it (`docs/design/approved/pick-team/map.js`): walls, lanes, the river and its pits, a stone court in each base, the lanes' towers, inhibitors and nexus. Its plan is `riftPlan.ts`, in its own 720 square (`PLAN`; `ofRift` turns a point into a share of the Rift); its colours are the game's (`src/theme/game.ts`), the same in every league.
- `Tile.tsx`: `Tile`, one player on the Rift or the bench, as the approved picture (`docs/design/approved/pick-team/`): a price chip over it and `×` to take him out (front door); on the Rift, his role strip (`Top`, `Flex`, `Coach`); his team's kit on a solid card, C past its top right corner, or inside it (`markInside`, Pick Team, so Support's tile never covers a Bot Captain's), and a yellow warning triangle for his news (`NewsFlag.tsx`, which Home's warning row places too); team code and name on a white plate with your dot; then a dark band: points and series, or fixtures; selected, fit, or dim (darkened).
- `Rift.tsx`: `Rift`, the map with the tiles stood on it: square, as big as the first screen allows, its tiles sized as shares of it; narrower than `measure.riftPhone` it takes the phone's tile sizes and places, the tiles a share of it on the narrowest phones so none stands on the one beside it.
- `slots.ts`: where each starter stands, in the 720 square, on a desk and on a phone: `RIFT_SLOTS` (Pick Team, the front door): Top level with Flex, Jungle and Mid in their places, Coach under Top, Bot beside Support under Flex. A tile stands at the same share of the Rift at any width.
- `WeekRift.tsx`: a played week on the Rift, cut to its playfield (`RiftMap`'s `cut`): each starter's role, shirt on his team's colour, team and name, and points; on a phone the shirt on a faint panel, only Flex and Coach named (`docs/design/approved/landing/`, `docs/design/approved/points/`). Nothing on it is tapped.
- `MarkBadge.tsx`: the Captain's C, round and filled, one way everywhere, `small`, `card` or `sheet`; `Mark` and `MARK_NAME`. The page places it.
- `SlotName.tsx`: a slot's label on a tile; the Flex's with its hover, Any role.
- `RoleIcon.tsx`: the role icons: top, jungle, mid, bot, support, coach, flex.
- `Shirt.tsx`: a team's kit (`data/<region>/shirts/`), as a tile wears it, or the plain shirt with a team code.
- `roles.ts`: role names, the five player roles (`ROLE_KEYS`), the lineup order, the squad's size (`squadSize`), the role a Flex plays (`flexPlays`); a player's role or coach (`PersonRole`), the squad's nine places (`SquadSlot`, `SQUAD_SLOTS`, `BENCH_SLOTS`, `isBench`), and the server's slots as the Rift's and back (`RIFT_SLOT_OF`, `STARTER_SLOT_OF`).
- `sort.ts`: how a list of players to pick from is sorted, one with no figure yet last.
- `words.ts`: the Rift's words, and those the squad's screens share: `SQUAD_WORDS`, a role's players as a group (`ROLE_PLURAL`), and the player lists' (`LIST_WORDS`, `SORT_WORDS`, `sortLabel`, `teamLabel`, `keyFor`).
- `BenchBar.tsx`: the bench, a panel on the Rift's ground, its tiles (`BenchTile`: the Rift's own `Tile` under its order and role, `1. Mid`, as FPL's bench and its `1. DEF`; it can be chosen). No swap key: tap one bench player, then the other (Craig, 16 Nov 2026).
- `EmptySquad.tsx`: the squad between the splits, on Pick Team, Transfers and the front door: seven shut slots and the bench's two, nothing to tap (`docs/design/approved/between-splits/`).
- `BreakPage.tsx`: Pick Team and Transfers between the splits, the same page under each one's name.
