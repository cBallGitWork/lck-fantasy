# convex/following

Following and the feed (spec/14).

- `follows.ts`: follow requests, accepting, unfollowing, removing and blocking a follower.
- `feed.ts`: a manager's feed: followed managers' moves and swaps, series points and big Carries.
- `lines.ts`: the cheer lines' rules: adding, approving and seeding lines, the no-player check. No table holds them yet.
- `fit.ts`: the lines that fit a receiver's week, weighted, and filling a line's placeholders.
- `cheers.ts`: sending cheers and jeers, where they park, and sponsor cheers.
- `refused.ts`: `Refused`, thrown by a follow, line or cheer that breaks a rule.
- `following.fixture.ts`: test follows and line settings. Test-only files carry two dots in their name, so Convex never deploys them: `*.fixture.ts` for test data.
