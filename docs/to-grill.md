# To grill

What Craig hasn't settled yet. Nothing here is the product until a `/grill` moves it into
[SPEC.md](../SPEC.md). A grill deletes the lines it settles.

## From the regression pack (8 Dec 2026)

Five more of the pack's open questions (`qa/regression-pack.csv`, Type `Open question`), the
P1s that move points; the rest wait in the pack.

- **A series moved into the next week** (SC-626, SC-156). HLE v KT is postponed from week 3 to
  week 4's Monday: their players have no series in week 3 and two in week 4. Recommended: count it
  in the week it is played, as FPL does a moved fixture (keep what the code does). Alternative: it
  still counts in week 3, held open until it is played.
- **A forfeit** (SC-621). BFX can't field five and the LCK gives DNS a 2-0 with no games played.
  Recommended: the coaches score it as a series, DNS's +3 and BFX's −1; the players played no
  games, so they score nothing and can be auto-subbed. Today nothing is stored. Alternative: a
  forfeit scores nothing for anyone.
- **Stats corrected after a week closes** (SC-640, SC-145). A final series' kills are corrected in
  the next day's Oracle's Elixir file. Recommended: a correction counts until the gameweek is
  final; after that the week's points and ranks never move, as FPL freezes a finished week. Today
  the closed week rescores. Alternative: always rescore.
- **A player moves team mid-split** (TR-602). Mid-split, a player joins a team the manager already
  owns 2 of, so the squad holds 3. Recommended: as FPL, the squad keeps him; the manager's next
  confirm must bring it back to 2, and no admin top-up. Alternative: Flol sells the extra at the
  next deadline, as at the split break.
- **Captain ×1.5 on two series** (SQ-411). The Captain scores 5 and 5 in two series in a week.
  Recommended: ×1.5 on the week's 10, giving 15, one rounding (keep what the code does).
  Alternative: per series, 7 + 7 = 14.

## The LEC, left over (18 Nov 2026)

- Crests for the LEC teams made as the LCK's were ([docs/design/approved/crests](design/approved/crests/README.md)):
  the real logos fetched from the web, then one designer describes each to another, with the
  team's memes, fanbase, mascots and lore, and the second draws from that alone (Craig, 17 Nov
  2026).

## The sim, left over (21 Nov 2026)

- Whether a replay whose feed went down holds the Sim page's Next day and Play to end (spec/15,
  The clock): built as no, so one bad game can't lock the sim; spec/15 says only "until the day's
  replays are final" (#451).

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
