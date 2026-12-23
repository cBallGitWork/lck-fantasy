# Korean touches

Craig's answers only, from the `/grill` of 13 Nov 2026. Where this file is silent the rule is
FPL's, or FPL's logic ([SPEC.md](../SPEC.md), the base assumption). Open questions are in
[docs/to-grill.md](../docs/to-grill.md). None of these touches points, except where it says so.

## Fake ads

Flol has no sponsors, so made-up Korean sponsors drawn from LCK memes fill the slots FPL sells.

- Where: a "presented by" line in the header, banner slots between sections on pages, and the
  sponsor's badge beside your Overall tier (Craig, 14 Nov 2026), and a made-up hangul sponsor
  word on each team's shirt (Craig, 16 Nov 2026).
- Each ad is data an admin adds: a name, art, a line of copy, and where it shows. Claude drafts
  them, and Craig approves each before it goes live.
- Real players appear only as memes and nicknames, never as a real person endorsing a product.
  Example: Unkillable Demon King Energy is fine; Faker drinks X is not.
- Tapping an ad opens a short card explaining the meme behind it, with its source.
- An ad shows its name in English, with no hangul (Craig, 23 Dec 2026, over 13 Nov's hangul with
  the English beneath; see [Hangul](#hangul)). Every page with an ad carries the line "All
  sponsors are made up."
- Each slot shows one approved ad, picked at random on each visit. About 10 are ready for the
  beta.
- The 10 are drawn and shown to Craig one by one for his yes (Craig, 30 Nov 2026, "Yes to all").

## Shirts and crests

Each team has a fun shirt and a crest, Flol's own drawings (Craig, 16 Nov 2026).

- A player in your squad on a pitch gets a shirt: the Rift and its bench.
- A team on its own gets a crest: fixtures, results, standings, the Series scorebug, the Teams
  tab, the coach, a supporter league. An empty portrait slot takes the crest until photos exist.
- A player or team row carries the team's crest beside its team bar, role icon or not: about 24px
  in a player row, about 40px in a team-only row (fixtures, standings, Teams) and on the player
  card. The exact sizes are settled in the Transfers `/design` round (Craig, 30 Nov 2026, "Yes to
  all", then "Crests too small?"; over 24 Nov's setting crests aside, which had left a row a role
  icon leads with no team mark).
- A colour fill only where a crest won't fit, as Live's stream scorebug.
- Player photos go on the player card and in Card view, the broadcast lineup; the Rift keeps
  shirts, as FPL (Craig, 17 Nov 2026).
- The photos are the LCK's media-day portraits from its Flickr, one per player per split, saved
  and served by Flol, never hotlinked, and credited "Photo: LCK" (Craig, 17 Nov 2026).
- Every page's foot carries Riot's Legal Jibber Jabber notice, and so do the Terms: "Flol was
  created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot
  Games does not endorse or sponsor this project." Riot's policy requires it (checked 17 Nov
  2026, riotgames.com/en/legal; Craig, 17 Nov 2026).
- The kit colours are data. DNS's, DK's and BFX's are guesses, fine for the beta (Craig, 16 Nov
  2026).

## Cheers and jeers

LCK fans park LED trucks outside a team's base: protest trucks after bad play, coffee trucks to
cheer. Flol's cheers and jeers keep the trucks' LED panel, credited to a made-up truck-hire
sponsor; they and their lines are in [spec/14](14-following.md#cheers-and-jeers).

## Birthday week

- In the gameweek of a player's birthday, a cake shows by his name everywhere and a banner on his
  card. Looks only, no points. Birthdays come with the player data.

## Hangul

- No hangul shows on any screen, in any region (Craig, 23 Dec 2026: "its just confusing and
  extra ui"). Example: the Leagues page's title reads `Leagues`, not `Leagues 리그`, and a team, a
  tier and a role show their English name alone.
- Two things keep theirs: the sponsor word on each team's shirt, as artwork, and the 화이팅 in the
  sign-up cheer ([spec/09](09-onboarding.md)).
- So the hangul banner is gone: a manager types no hangul version of their team name, and Home and
  the profile show the team name alone (Craig, 23 Dec 2026, over 13 Nov's banner in the favourite
  team's colours).
