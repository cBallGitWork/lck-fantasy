# src/rift

The Rift: the map, the starters on it, the bench beside it and the role icons. Import them from `src/rift` (`index.ts`). The Rift builds on `src/parts`, through its `index.ts`; parts never import the Rift.

- `RiftMap.tsx`: Summoner's Rift from the game's own minimap, as the approved picture draws it (`docs/design/approved/pick-team/map.js`): walls, lanes, the river and its pits, a stone court in each base, the lanes' towers, inhibitors and nexus. Its plan is `riftPlan.ts`, in its own 720 square (`PLAN`; `ofPlayfield` turns a point into a share of the Rift cut to its playfield); its colours are the game's (`src/theme/game.ts`), the same in every league.
- `slots.ts`: where each starter stands: `RIFT_SLOTS` in the 720 square on a desk (Top level with Flex, Jungle and Mid in their places, Coach under Top, Bot beside Support under Flex), `WEEK_PHONE_SLOTS` on a phone. A tile stands at the same share of the Rift at any width.
- `WeekRift.tsx`: a week on the Rift, cut to its playfield (`RiftMap`'s `cut`): each starter's role, shirt on his team's colour, team and name, and points; on a phone the shirt on a faint panel, only Flex and Coach named (`docs/design/approved/landing/`, `docs/design/approved/points/`). With `onTap` each tile is a key: on Points the tapped one framed, `Live` or who he still plays by his total, his week's opponents under it, an auto-sub's mark by the slot's name. On Pick Team each starter has a `plan`, the week still to play: his opponents where the points stand, his news over his shirt, the role a Flex plays, and after a tap the swap mark or a step lower (`docs/design/approved/pick-team/`).
- `RiftBenchRow.tsx`: a bench player's row beside the Rift, or under it on a phone, on Points and Pick Team: order, shirt, role, name, the page's line under them and what stands at its end; framed, marked for a swap or lowered as a tile. Slots view's bench is the lineup's own (`src/parts`, `BenchRow.tsx`).
- `boardView.ts`: Rift view and Slots view, and the one remembered choice Pick Team and Points share.
- `MarkBadge.tsx`: the Captain's C beside a name on Home, with its hover; `Mark` and `MARK_NAME`. The C on a shirt is `CaptainMark` (`src/parts`).
- `PlayerTable.tsx`: the list a squad is picked from, Transfers' and Pick your squad's: search, Team, roles, heads that sort, a row a player; `playerList.ts` filters and sorts it.
- `RoleStrip.tsx`: the role filter over a list of players, Transfers' and Pick your squad's; an icon over each name on a phone.
- `RoleIcon.tsx`: the role icons: top, jungle, mid, bot, support, coach, flex.
- `roles.ts`: role names, the five player roles (`ROLE_KEYS`), the lineup order, the squad's size (`squadSize`), the role a Flex plays (`flexPlays`); a player's role or coach (`PersonRole`), the squad's nine places (`SquadSlot`, `SQUAD_SLOTS`, `BENCH_SLOTS`, `isBench`), and the server's slots as the Rift's and back (`RIFT_SLOT_OF`, `STARTER_SLOT_OF`).
- `sort.ts`: how a list of players to pick from is sorted, one with no figure yet last.
- `words.ts`: the Rift's words, and those the squad's screens share: `SQUAD_WORDS`, a role's players as a group (`ROLE_PLURAL`), and the player lists' (`LIST_WORDS`, `SORT_WORDS`, `SORT_CHOICES`, `keyFor`).
- `SquadTable.tsx`: the squad beside that list on a desk, Transfers' and Pick your squad's: the band with its columns' heads, a row a player, sold or empty, then the bench; `slotWords.tsx` names a slot (`Flex · Top`).
- `EmptySquad.tsx`: the squad between the splits, on Pick Team, Transfers and the front door (there `list`): seven shut slots and the bench's two, nothing to tap (`docs/design/approved/between-splits/`).
- `BreakPage.tsx`: Pick Team and Transfers between the splits, the same page under each one's name.
