# convex/settings

The Settings page (spec/12, Settings), for the signed-in manager alone.

- `download.ts`: Download my data's six parts, every region's teams in them.
- `page.ts`: what the manager has saved, with the locks, the name cap, the next deadline, the sign-in's email and the teams in other regions; and Save, every setting at once, one write towards the saves limit. The favourite team and country move their leagues through `convex/leagues/store.ts`.
