# convex/following

Following and the feed (spec/14).

- `follows.ts`: follow requests, accepting, unfollowing, removing and blocking a follower.
- `page.ts`: the calls the profile and the Following page make: follow, stop, accept, remove, block and unblock, each by `follows.ts`'s rules, and the lists they read.
- `followTables.ts`: `follows` and `blocks`, between managers, so in both regions.
- `weeks.ts`: what the feed is made from: a gameweek of each manager you follow, once its deadline has passed.
- `feed.ts`: a manager's feed: followed managers' moves and swaps, series points and big Captains. The page runs it on the week's games.
- `lines.ts`: the cheer lines' rules: adding, approving and seeding lines, the no-player check. No table holds them yet.
- `fit.ts`: the lines that fit a receiver's week, weighted, and filling a line's placeholders.
- `cheers.ts`: sending cheers and jeers, where they park, and sponsor cheers.
- `following.fixture.ts`: test follows and line settings. Test-only files carry two dots in their name, so Convex never deploys them: `*.fixture.ts` for test data.
