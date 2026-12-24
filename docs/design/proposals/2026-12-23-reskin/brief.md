# Home, for the reskin: the brief

> **Superseded, 23 Dec 2026.** This is the first brief, kept as the record of what the four first Homes were drawn to. The brief in force is [home-brief-2.md](home-brief-2.md), and the page is settled in [merge-list.md](merge-list.md) and [merge-list-2.md](merge-list-2.md). Since this was written Craig has removed the hangul, the LED panel and the line saying what Flol is.

The reskin's first page (Craig, 23 Dec 2026). Every look draws the same Home on the same data
(`shared.js`), so the pictures differ only in the look. The state drawn: nothing live, the evening
before Week 4's deadline. Each look is drawn at 1440 and at 390, in the LCK's and the LEC's colours
(`?r=lec`).

## What Home must show (spec/12, Home)

Nothing here is new, and nothing is left out. What changes is how it is drawn and where it sits.

1. **Top bar:** the Flol wordmark; Home, Pick Team, Transfers, Points, Leagues, Stats, Schedule,
   Live; the region switcher, two keys, LCK and LEC (spec/16); the team's name as the account menu.
2. **Head:** the team's name (in the LCK, its hangul too); Overall as a tier: the tier crest, the
   tier, the rank and its move.
3. ~~What Flol is~~: removed (Craig, 23 Dec 2026: the manager is signed in and knows).
4. **The week's lineup:** the 7 starters (Top, Jungle, Mid, Bot, Support, Flex, Coach), each with
   his role, his team, his name, the week's opponents, the Captain's C, and `Not starting` where it
   applies. Under them the bench, in its order.
5. **Deadline:** the countdown; Pick Team (the page's one filled key) and Transfers; free transfers;
   a warning for each starter who may not play, opening Pick Team; the next three deadlines.
6. **Last week:** your total and `Final`; Average; Highest; the week's Star and Flop, each with his
   points and how many own him. Points › opens Points.
7. **The week's series:** each with its day and time.
8. **Following:** the latest three, each with points and Cheer / Jeer ›; the latest cheer or jeer as
   its LED panel; Following ›.
9. **All managers:** Most captained (a share), Most bought and Most sold (counts).
10. **Leagues:** each league's rank and move; All leagues ›.
11. **Foot:** Riot's notice.

## What stays, drawn as it is

Crests and shirts (`data/<region>/crests`, `shirts`), the role icons and fact marks (`shared.js`),
the tier crest (`../../approved/tier-crests/crest.js`), the LED panel as a dotted amber-on-black
picture, red for up and blue for down in the LCK (green and red in the LEC), a player's team before
his name (`T1 Faker`), the Captain's C, no explainer lines bar the one, Riot's notice.

## What is out

Sponsors: no slot, badge or `presented by` (parked, issue 850). The Rift is not on Home.

## What is open

Everything else: ground, colours, type, shape, row height, the frame, the layout and the order.

## The test

Put the picture beside today's Home (`../../approved/home/1440-idle.png`). If it could pass for a
recolour of it, it fails (Craig, 23 Dec 2026).
