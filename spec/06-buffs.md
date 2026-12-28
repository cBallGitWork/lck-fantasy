# Buffs

Craig's answers only, from the `/grill`s of 12 and 13 Nov 2026 and of 21 Dec 2026, and his call
of 24 Dec 2026. Where this
file is silent the rule is FPL's, or FPL's logic ([SPEC.md](../SPEC.md), the base assumption).
Open questions are in [docs/to-grill.md](../docs/to-grill.md).

## Buffs are data

- "we will have chips, undecided yet, but build the ability for us to make them" (Craig, 12 Nov
  2026).
- A buff is data: a name, one effect from a list the code offers, how many a manager gets each
  split, and which stages allow it ([spec/10](10-season-and-gameweeks.md)). Buffs reset at the
  split ([SPEC.md](../SPEC.md)).
- The effects:
  - a second Captain for one gameweek, both scoring ×2 ([spec/04](04-captain.md));
  - the coach scores ×3 for one gameweek: kept in the code, unused by the 2027 buffs, so it can
    come back as data (Craig, 21 Dec 2026);
  - the bench scores too (FPL's Bench Boost): kept the same way, unused;
  - the week's transfers are free and unlimited (FPL's Wildcard);
  - a squad for one week with no budget and no team cap (FPL's Free Hit, loosened).
- A manager plays at most one buff a gameweek.
- Playing a buff asks for a confirm first (Craig, 30 Nov 2026, "Yes to all").
- Only Remake and Limitless change the transfers or a limit; the other buffs change points only
  (Craig, 21 Dec 2026; on 17 Nov no buff did).

## The buffs

| Buff | Effect | Played on | Like |
|---|---|---|---|
| Double Captain | A second Captain for the gameweek; both score ×2 and wear C (Craig, 17 Nov 2026; Dual Carry before) | Pick Team | none |
| Remake | The week's transfers are free and unlimited, and stay (Craig, 21 Dec 2026) | Transfers | FPL's Wildcard |
| Limitless | A squad for one week with no budget and no team cap; the old squad is back at the next deadline (Craig, 21 and 22 Dec 2026) | Transfers | FPL's Free Hit |

Where each is played follows FPL: the rebuilds on Transfers, Double Captain on Pick Team (Craig,
21 Dec 2026). Pick Team shows all three, one that can't be played greyed, never missing (Craig,
28 Dec 2026).

Double Captain example: the Captain scores 12 and the second Captain 10, so they give 24 and 20,
not 18 and 10. Either one playing no game just scores nothing; nobody steps in. ×2, not the
Captain's ×1.5: a player scores about 6–7 a series and plays 2 a week, so ×1.5 added only about
6 (Craig, 17 Nov 2026).

Make Captain on the second Captain swaps the two, as FPL swaps captain and vice (Craig, 8 Dec 2026).
Example: Faker C and Chovy second; Make Captain on Chovy gives Chovy C and Faker second.

## Remake

Craig, 21 Dec 2026. It came back once knockouts stopped being unlimited
([spec/03](03-transfers.md#knockouts)), so the season has more ordinary weeks to plan around.

- Every transfer that week is free, those confirmed before Remake too: their −6s are dropped.
- Banked free transfers are kept, and the next week still adds 1, as FPL since 2024/25. Example:
  2 banked, Remake in week 5, 3 free in week 6.
- Once confirmed it can't be cancelled or undone, as FPL's Wildcard.
- It can't be played in a week whose transfers are already unlimited, such as a split's opening
  window: it shows greyed out there.
- Its transfers count towards price moves ([spec/02](02-prices-and-budget.md)), as any
  transfer does, but not towards the leagues' tie-break ([spec/08](08-leagues.md)).

## Limitless

Craig, 21 Dec 2026; roles kept, 22 Dec 2026.

- For one gameweek the squad has no budget and no cap on players from one team.
- Everything else about the squad stays as in any week ([spec/01](01-squad-and-slots.md)): 9 in
  the squad, each slot's role, at least one of each role, and auto-subs into the player's own role
  or the flex. Example: five T1 starters over budget is fine; a mid in the top slot is not.
- Roles were off in the first version; looser slots bring too many bugs (Craig, 22 Dec 2026).
- Its transfers are free and unlimited, as FPL's Free Hit: Transfers reads Free transfers
  `Unlimited`, Cost `0` and Budget `No limit` (Craig, 23 Dec 2026, on the picture).
- At the next deadline the squad saved before Limitless comes back, with its bank.
- A −6 confirmed before Limitless stays, unlike Remake's, and that transfer can't be undone while
  Limitless is on: he is in the squad that comes back (Craig, 23 Dec 2026). Example: Zeus bought at
  −6, then Limitless: the −6 counts this week, and Zeus is back next week.
- Once confirmed it can't be cancelled or undone, as FPL's Free Hit.
- It can't be played in a week whose transfers are already unlimited, such as a split's opening
  window, as FPL's Free Hit (Craig, 25 Dec 2026).
- It is invisible to the market, so the prices don't crash when the squads switch back: its
  transfers and its squad count for no price move, no ownership and no tie-break.
- It can be played in every stage, knockouts and the final included.
- It goes live only once the simulated season has played it clean, aiming for the LEC's playoffs
  in March 2027. Double Captain and Remake come first.

## Dropped

- Bench Boost, the bench scoring too for a gameweek (Craig, 24 Dec 2026). Its effect stays in the
  code's list. The bench scores only through auto-subs ([spec/01](01-squad-and-slots.md)).
- Coach Diff, the coach ×3 for a gameweek, replaced by Remake (Craig, 21 Dec 2026). Its effect
  stays in the code's list.
- Elder Dragon, one team's players ×2 for a week: "a stack of a stack" (Craig, 21 Dec 2026).

## How many, and when

- Three buffs, one of each per split: Double Captain, Remake, Limitless (Craig, 24 Dec 2026; there
  were four, with Bench Boost). One left unplayed when the split ends is lost.
- The January closed tests have Double Captain and Remake, then Limitless once it is live (Craig,
  21 and 24 Dec 2026).
- Every buff can be played in every stage, knockouts included.
