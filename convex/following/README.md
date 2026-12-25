# convex/following

Following and the feed (spec/14).

- `follows.ts`: follow requests, accepting, unfollowing, removing and blocking a follower.
- `page.ts`: the calls the profile and the Following page make: follow, stop, accept, remove, block and unblock, each by `follows.ts`'s rules, and the lists they read.
- `followTables.ts`: `follows` and `blocks`, between managers, so in both regions.
- `weeks.ts`: what the feed is made from: a gameweek of each manager you follow, once its deadline has passed.
- `feed.ts`: a manager's feed: followed managers' moves and swaps, series points and big Captains. The page runs it on the week's games.
- `lines.ts`: the cheer lines' rules: adding and approving lines, the no-player check.
- `lineStore.ts`: the lines stored, for an admin to add, load the drafts (`data/cheer-lines.json`) and approve.
- `fit.ts`: the lines that fit a receiver's week, and filling a line's placeholders.
- `receiver.ts`: a receiver's last final gameweek, read from what the week's finish stored.
- `weekMoves.ts`: each manager's ranks, their move and whether their score was high or low, kept as a gameweek turns final.
- `cheers.ts`: whether a cheer or jeer can be sent.
- `cheerStore.ts`: the picker's and the page's calls: the lines that fit, sending one, those sent and received.
- `cheerTables.ts`: `cheers`, each in one region's season, and `cheerLines`, shared by every region.
- `following.fixture.ts`: test follows and line settings. Test-only files carry two dots in their name, so Convex never deploys them: `*.fixture.ts` for test data.
