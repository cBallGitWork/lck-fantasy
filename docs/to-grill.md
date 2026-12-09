# To grill

What Craig hasn't settled yet. Nothing here is the product until a `/grill` moves it into
[SPEC.md](../SPEC.md). A grill deletes the lines it settles.

## The LEC, left over (18 Nov 2026)

- Crests for the LEC teams made as the LCK's were ([docs/design/approved/crests](design/approved/crests/README.md)):
  the real logos fetched from the web, then one designer describes each to another, with the
  team's memes, fanbase, mascots and lore, and the second draws from that alone (Craig, 17 Nov
  2026).

## From the regression pack, round 2 (8 Dec 2026)

Asked on 8 Dec 2026 and not yet answered (the gold lead question was answered instead).

- **A step towards a zero bank** (TR-432, TR-103). Split 2 reprices a squad to a bank of −₩3m.
  Recommended: a confirm that doesn't make it worse is allowed, so a sale to −₩1m saves.
  Alternative: only a confirm reaching ₩0 or more, as the code does today.
- **Flol's fix sells the Captain** (TR-433). Recommended: C passes as when the manager sells him
  ([spec/04](../spec/04-captain.md)), and Flol's fixes don't count as transfers for prices or the
  tie-break. Alternative: the player Flol buys in wears C.
- **Flol's fix and the coach** (TR-109). Recommended: "the most expensive player left" includes the
  coach when he is the dearest pick. Alternative: players only, as the code does today.

## The coach's level (9 Dec 2026)

- In the 2026 backtest the coach scores 4.4 a series against support's 3.7, above the lowest role,
  not a little under as spec/05 says. Craig: tune the coach's values down, data only (9 Dec 2026).
  Waits for the numbers to bring back to him (SC-027).

## From LiveFPL (27 Nov 2026)

Craig had livefpl.net gone through for what it tells an FPL manager that FPL doesn't, then six
reviewers ranked it. The top four are grilled (27 Nov 2026: spec/08, spec/12).

Not sent, for a later word: played, live and to play (3 of 6); who to root for, as points (3);
effective ownership on every player (2).

## Open from the foundations work (11 Nov 2026)

- A fixture difficulty view, as FPL's: each team's next weeks, marked easy to hard (five reviewers,
  24 Nov 2026, as colour that carries a fact). Unspecced: what rates a fixture, where it shows, and
  whether the plate allows a tinted cell.
- ~~A cheer's or jeer's panel drawn as the side of an LED truck~~: settled 30 Nov 2026 ("Yes to
  all"; spec/14). Left: the Following tab, a `/design` round.
- Whether sign-up still asks the favourite team once the front door asks it first (spec/09, 30 Nov
  2026), and how the front door's row of crests sits before the pick.

- The team's name on its shirt, so a 28px shirt says whose it is, such as the code on the hem or
  collar (Craig, 17 Nov 2026). Redraws all ten: for the shirts' design round after the reskin.
- The screens and the look ([docs/design/](design/)). Shirts and player photos are settled in [spec/13](../spec/13-korean-touches.md#shirts-and-crests).

## From the regression pack (30 Nov 2026)

Five of the pack's 157 open questions (`qa/regression-pack.csv`, Type `Open question`); the rest wait in the pack.

- **Ties on points and transfers** (LG-404). Two managers on 412 points and 3 transfers: who ranks
  higher, and are the transfers counted over the season or only the tab's weeks? Recommended: they
  share the rank, as FPL, and transfers count over the tab's weeks (the code counts the tab's weeks
  today). Alternative: break the last tie on who joined first.
- **A tie on Legend's line** (LG-056, LG-405). With 10 managers, ranks 4 to 6 are level on points
  and transfers: does Legend take 4 or 6? Recommended: keep what the code does, all the tied go
  into Legend, so Legend can be a little over half. Alternative: the tied all go into Rise, so
  Legend is never over half.
- **League names: a cap and moderation** (LG-067, LG-068, LG-802). The box stops at 30 letters, the
  server checks none, and any word is allowed. Recommended: 30 is data, checked on the server too,
  and an admin can rename an offensive league as with banners. Alternative: a word list that refuses
  names at the box.
- **"This gameweek" after its deadline** (LG-075). A league made on Saturday after week 4's deadline:
  is "this gameweek" week 4 (already locked) or week 5? Recommended: week 5, the next one open for
  transfers, as FPL. Alternative: week 4, so the league counts the week being played.
- **Private league ranks: 3 or 3rd** (LG-159). spec/08's example reads "Pub League 3rd" and spec/12
  says plain numbers everywhere; the list shows "3rd" and the profile "3". Recommended: plain
  numbers everywhere, spec/12's rule. Alternative: ordinals in private leagues only.
