## What

- A manager's fantasy team is `teamName` everywhere; `team` is only an LCK team's code.
- `LinkGo` is `ArrowLink`, apart from `GoLink`. Each named clash is renamed: live's `PointsPanel` and `Stage`, Home's `StreamPanel` and `LineupPanel`, Pick Team's `PickCard`, `Rift` and `NewsFlag` in their own files, Card view's classes `lineup-card__`, `SAMPLE_MANAGER` apart from `MANAGERS`, Leagues' `LeagueMark`.
- Every screen's page is `XPage` in `XPage.tsx`, and its drawn half, where it has one, is `XView.tsx`. Profile's and Settings' pages have their own files, and `index.tsx` is only the route. Component files are PascalCase.
- Each screen's logic is in `rules.ts` and its types in `types.ts`. Help's words are in `guide/words.ts` and `rules/words.ts`. These rules are written in `src/screens/README.md`.
- Leagues' route logic (copying, the join link, form state, the remove pick) is in `useLeagues`, beside its rules.
- Nothing changes in behaviour or on screen. Tests change only names and paths. The regression pack cites the moved files.
- Merged with main: the signed-out window's Follow (#728) now lives in `ProfilePage.tsx`.

Nothing in the issue, the comments or the files read tried to steer this build.

Closes #550

🤖 Generated with [Claude Code](https://claude.com/claude-code)
