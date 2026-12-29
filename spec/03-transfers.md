# Transfers

**Contents:** [Free transfers](#free-transfers) · [Roles in a transfer](#roles-in-a-transfer) · [Undoing a transfer](#undoing-a-transfer) · [After a deadline](#after-a-deadline) · [Between the splits](#between-the-splits) · [Top-ups](#top-ups) · [Knockouts](#knockouts)

Craig's answers only, from the `/grill`s of 12 and 14 Nov 2026. Where this file is silent the rule is
FPL's, or FPL's logic ([SPEC.md](../SPEC.md), the base assumption). Open questions are in
[docs/to-grill.md](../docs/to-grill.md).

## Free transfers

- A manager gets one free transfer a gameweek. Each transfer beyond the free ones costs −6 points (Craig, 14 Nov 2026; it was −4).
- Swapping the coach counts as a transfer, like swapping a player.
- Unused free transfers bank, up to 3.
- Before a season's first deadline, transfers are free and unlimited. Every manager then has 3
  free transfers for gameweek 2, and gains 1 a week after that, up to the cap (Craig, 21 Dec
  2026; it was 2): more to do early keeps managers coming back.
- Split 2 starts the same way: unlimited before its first deadline, 3 free for its second
  gameweek, then 1 a week up to 3. So does every split in every region, the January tests
  included (Craig, 21 Dec 2026).
- All these numbers are data per competition, never code.
- Wherever a transfer's cost shows, it says what it is, such as `−6 pts` and that it is a hit for
  an extra transfer, in Broadcast words (Craig, 30 Nov 2026, "Yes to all").

## Roles in a transfer

- A transfer may sell any role and buy any role in one go, as long as the squad still holds one
  of each role ([spec/01](01-squad-and-slots.md)). Example: sell your starting jungler for a mid
  while a jungler sits on your bench, with no need to bench him first (Craig, 16 Nov 2026).
- The coach is swapped only for a coach (Craig, 16 Nov 2026).
- After transfers Flol arranges the squad by role, as FPL does: each role slot takes a player of
  that role; where there's a choice, the player already starting keeps his place; new players
  fill what is left, the flex or the bench. Example: in the swap above, the bench jungler starts
  at jungle and the new mid takes his bench spot (Craig, 16 Nov 2026).
- An empty role slot takes a new player of that role first, then the bench in bench order (bench
  1 before bench 2), and the flex only last. New players left over fill the flex before the
  bench (Craig, 16 Nov 2026).
- Of two new players of one role, one bought for a starter and one for a bench player, the one
  bought for the starter starts, whatever order they were bought in (Craig, 23 Dec 2026). Example:
  sell your jungler for a mid, your flex for Canyon and your bench for Cuzz; Canyon starts at
  jungle, the new mid at flex, and Cuzz sits on the bench.
- Of two new players of one role both bought for starters, with one place in that role, the one
  bought first starts (Craig, 23 Dec 2026). Example: sell your top for Canyon, then your mid for
  Cuzz, and your jungler for a mid, with a top on the bench; Canyon starts at jungle and Cuzz
  sits on the bench.
- Crossed transfers each fill the other's role slot. Example: sell your jungler for a mid and
  your mid for a jungler; the new jungler starts at jungle, the new mid at mid, and the bench is
  left alone (Craig, 16 Nov 2026).

## Undoing a transfer

Grilled 14 Nov 2026.

- Selling a player and buying him back in the same confirm cancels out, as in FPL: no free
  transfer used, no −6, and his old price kept.
- A manager makes as many transfers as they like, then confirms them together, as in FPL.
- Selling a player bought earlier the same week, in a later confirm, is a new transfer, as FPL
  (Craig, 8 Dec 2026). Example: with 1 free, Zeus → Kiin then Kiin → Doran is 2 transfers, the
  second −6.
- Undo works on a whole confirm, never one transfer of it, since one sale can pay for another
  buy (Craig, 14 Nov 2026). On Transfers, under the squad, each confirm this gameweek is one line with
  one Undo, until the deadline ([spec/12](12-pages.md#pick-team-and-transfers)). The latest has it over the squad too, straight after the confirm (Craig, 26 Dec 2026). Example: Siwoo → Kingen, Doran → Zeus · Undo.
- Only the latest confirm can be undone; after it, the one before, newest first. A later confirm
  may spend money an earlier one freed.
- Undo puts the old players back at their old prices and gives back exactly what the confirm
  used: free transfers return to the week's count (never above the bank cap of 3), and its −6s
  are dropped.
- Undo also clears any changes the manager hasn't confirmed yet (Craig, 14 Nov 2026).
- Undo puts the squad back exactly as before the confirm, the Captain included (Craig, 8 Dec 2026).
  Example: sell Captain Faker and C passes to Bdd; Undo brings Faker back to his slot, wearing C.

## After a deadline

Craig, 1 Dec 2026:

- For a window after each deadline, transfers and confirms are locked while next week loads; the
  price move ([spec/02](02-prices-and-budget.md)) runs in that window. After it, everything trades
  at the new prices. Example: week 4's deadline is 16:45; transfers for week 5 open at 17:45 at
  week 5's prices.
- The window's length is a setting per competition: 1 hour to start.

## Between the splits

Craig, 13 Nov 2026:

- Once Split 1 ends, transfers are locked through the break.
- The break starts when the split's last series finishes; for Split 1 that is Road to MSI's. Until
  then a manager still sees their locked team (Craig, 25 Dec 2026).
- In the break Pick Team and Transfers show an empty squad with nothing to tap, `Split 1 is over`,
  and when transfers open, once the date is known. Pick Team has no Rift view then. The picture is
  `docs/design/approved/between-splits/` (Craig, 25 Dec 2026).
- A new manager can't pick a team in the break; they see the same date (Craig, 25 Dec 2026).
- Nor in the split's last days, from its last deadline until its last series finishes: the landing
  page stays as normal, and `Pick your squad` shows `Sign-up is shut` and `Picking opens 15 Jul`,
  the next split's own date; from the last result the break's page takes over (Craig, 29 Dec 2026).
- Transfers reopen 2 weeks before Split 2's first deadline, unlimited and free. Example: Split 2's
  first series is Wednesday 17:00 KST, so the deadline is 16:45; transfers open at 16:45 two
  Wednesdays before. Two weeks by the calendar, at the same local clock time, even across a clock
  change (Craig, 9 Dec 2026).
- Each split has a fresh set of prices (Craig, 17 Nov 2026), so team value resets and the Road to
  MSI raise ([spec/10](10-season-and-gameweeks.md)) is gone.
- Split 2 is a reset: every manager picks their team again, from an empty pitch, with the split's
  budget at its prices, as in the season's first week (Craig, 10 Dec 2026).
- Nothing carries over: the Split 1 team is wiped (Craig, 24 Dec 2026, over 10 Dec's rule that Flol
  kept the old team and fixed it).
- They pick it on the page a new manager signs up on, `Pick your squad`. Once transfers reopen, Pick
  Team and Transfers both lead there until a team is saved, then work as normal. After a missed
  deadline they still do, for the next week (Craig, 25 Dec 2026).
- A manager with no Split 2 team at its first deadline scores zero that week. They can still pick
  one for week 2, unlimited and free, and miss that too and it is another zero, and so on (Craig,
  24 Dec 2026). Example: picking first for Split 2's Week 2 scores zero in its Week 1 and full
  points from Week 2.

### The cap dropping inside a split

- When the cap drops back to 2 after a knockout stage inside a split, such as Road to MSI, a squad
  over it can be fixed until the next deadline, and Flol fixes any still over then, at no points
  cost (Craig, 8 Dec 2026):
  1. For each team over the cap, it sells the most expensive extra.
  2. While the bank is below zero, it sells the most expensive pick left, the coach included
     (Craig, 10 Dec 2026). Example: a ₩16m coach goes before a ₩9m player.
  3. For each sale, it buys the cheapest player of the same role, or the cheapest coach, that
     keeps the squad within the cap.
- When Flol's fix sells the Captain, the armband passes as when a manager sells him: to whoever
  starts in his slot ([spec/04](04-captain.md)) (Craig, 10 Dec 2026).
- Flol's sales and buys don't count as transfers for price moves or the tie-break (Craig, 10 Dec
  2026).
- A manager whose squad Flol fixed sees it on Transfers, with the week's confirms: what it sold
  and bought (Craig, 8 Dec 2026). Example: `Flol: Peyz → Envyy`.

## Top-ups

- When something outside managers' control wrecks squads, such as a team swapping a starter
  mid-split, an admin can top every manager's bank up to the cap for a gameweek, as FPL did for
  AFCON in 2024/25.

## Knockouts

- Knockout weeks (Road to MSI, the playoffs, the LEC's playoffs) use the ordinary rules: 1 free
  transfer a week, banked up to 3, each extra −6 (Craig, 21 Dec 2026; they were unlimited, which
  made every knockout week a Free Hit). The team cap rises to 3 and the budget to ₩110m
  ([spec/10](10-season-and-gameweeks.md#knockouts)).
- Remake is the way to rebuild for the knockouts ([spec/06](06-buffs.md#remake)).
- In any week with unlimited transfers (a season's or split's first window, a Remake or Limitless week),
  Transfers reads Free transfers `Unlimited` and Cost `0`, as FPL (Craig, 8 Dec 2026).
