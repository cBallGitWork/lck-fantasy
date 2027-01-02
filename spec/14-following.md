# Following, cheers and jeers

Craig's answers only, from the `/grill`s of 14 Nov 2026 and of 16 Nov 2026 (the words). Where this
file is silent the rule is FPL's, or FPL's logic ([SPEC.md](../SPEC.md), the base assumption). FPL
has no following, so most of this is Flol's own. Open questions are in
[docs/to-grill.md](../docs/to-grill.md).

**Contents:** [Following](#following) · [The feed](#the-feed) · [Cheers and jeers](#cheers-and-jeers) · [Lines](#lines) · [Where it shows](#where-it-shows)

## Following

- In the beta, Split 1 (Craig, 16 Nov 2026), and in January's closed tests, where testers can follow
  test managers (Craig, 24 Dec 2026).
- By request, one-way: a manager asks to follow Minji, she accepts, and Minji's week shows in his
  feed. She sees his only if she asks too.
- A manager can unfollow, and can remove or block a follower.
- Block asks first: "Block Minji? They can't follow you again." Remove is one tap (Craig, 17 Nov
  2026).
- A block is one way: it stops the blocked manager following, not the one who blocked. It can be
  undone later (Craig, 9 Dec 2026).
- An empty part says so in one short line: `No requests`, `No cheers or jeers this week`, `You
  follow no one` (Craig, 17 Nov 2026).
- Profiles stay public, as in FPL ([spec/12](12-pages.md)); the feed is what needs the yes.
- A follow request is sent from the manager's profile, which opens from any league table. There
  is no search (Craig, 14 Nov 2026).
- Tapping Requested cancels the request, back to Follow, with no confirm (Craig, 17 Nov 2026).
- A manager can follow up to a cap, held as data per competition (drawn as 50). Requests still
  waiting count towards it (Craig, 9 Dec 2026).

## The feed

One timeline of every manager followed, newest first, split by gameweek (Craig, 14 Nov 2026).
For each manager followed:

- their points at the end of each series;
- a big Captain: a Captain scoring 20 or more in a series after the ×1.5, about 1 series in 10 on
  2026's data. The 20 is data;
- at each deadline, their transfers and buff, then how each swap is doing as series finish.
  Example: Chovy → Faker, +6 so far. Only points that reached their score count, so a player
  bought and left on the bench adds nothing (Craig, 2 Jan 2027). Following also gives what the swaps have gained between them
  (the picture, 1 Jan 2027). A deadline with no transfers and no buff has no row (Craig, 9
  Dec 2026).

On Following a manager's name has the crest of their favourite team beside it (the picture, 1 Jan
2027).

## Cheers and jeers

Cheers and jeers are the feed's reaction, after LCK fans' LED trucks
([research](../docs/research/truck-culture.md)). They were called trucks until 16 Nov 2026,
when a QA panel of five testers couldn't tell what a truck was (Craig: "Cheer jeer and we can add
truck hire as a sponsor").

- A manager can cheer or jeer anyone they follow on any feed item of the live gameweek, or of the
  previous gameweek until the next one starts (Craig, 14 Nov 2026): one cheer or jeer per manager
  followed per gameweek.
- A **cheer** praises the receiver's week, as the LCK's coffee trucks (커피차) do; a **jeer**
  mocks it, as the protest trucks do.
- The key on a feed row reads `Cheer / Jeer ›` and opens the picker, on Home and on Following
  (Craig, 16 Nov 2026). On Following it has a thumb at each end in place of the `›`, and shows once
  for each manager, on their newest row of the week (the picture, 1 Jan 2027).
- The picker opens on Cheer with its first line chosen; nothing sends until Send (Craig, 17 Nov
  2026).
- What arrives is a row: Cheer or Jeer as its label, on a small tile with a thumb on Following (the
  picture, 1 Jan 2027), the line, then the sender's team name. No truck, no LED panel and no truck-hire credit (Craig, 23 Dec 2026: "remove the
  truck feature too, keep it simple nobody knew what it means", over 16 and 30 Nov's LED panel).
  Example: `JEER`, SELL YOUR BOT LANER, then Minji's team name.
- It shows on the receiver's profile for the gameweek.
- No sponsor cheer: Flol has no sponsors (Craig, 23 Dec 2026, [spec/13](13-korean-touches.md),
  over 17 Nov's cheer to each private league's weekly top).

## Lines

- Lines are preset, never free text, so nothing needs moderating.
- Lines are a database, as Football Manager's dialogue is: each line has its kind (cheer or
  jeer), the week it fits (a trigger, such as the Captain blanked, a hit taken, a green
  arrow, top of the league, or any week), and a weight for how often it comes up. A manager picks
  from the lines that fit the receiver's week. An admin adds lines, and Craig approves each
  before it goes live.
- What the triggers mean (Craig, 15 Nov 2026). Every number is data:
  - **Which week:** a line fits the receiver's last final gameweek, and the cheer or jeer parks for
    the current one. Before the first week is final, only any-week lines show.
  - **Captain blank:** a Captain on 2 or fewer after the ×1.5, as FPL counts a blank. **A dear
    player's flop:** the receiver's dearest starter on 2 or fewer; `{price}` is his price.
  - **High and low score:** the global top 10% and bottom 10% of the gameweek.
  - **Top and bottom of the league:** first or last in a private league the sender and receiver
    are both in; `{league}` names it. If they share none, these lines don't show.
  - **Green and red arrow:** the gameweek's move in overall rank. **Buff wasted:** played, and
    the week ends below the global average; otherwise **buff played**.
- Lines fill in the receiver's own numbers. Example: WE DID NOT PAY ₩12M FOR A BENCH WARMER.
- A jeer's line never names a real player; it mocks the manager's own picks, in the protest trucks'
  formal-demand style. Example: MANAGEMENT MUST EXPLAIN THIS CAPTAIN PICK. A cheer's line may praise
  real players.
- Lines use FPL's lingo (green arrow, hit, bench headache, template) and LCK's, in UK English.
- The first draft set, written 14 Nov 2026 and not yet approved, is in
  [docs/research/truck-lines.md](../docs/research/truck-lines.md).

## Where it shows

- Home's Following card shows the latest feed items ([spec/12](12-pages.md#home)).
- **Following ›** opens the Following page: the feed, requests, the cheers and jeers received, and
  the counts of Following and Followers, each opening its list (the picture, 24 Dec 2026, over the
  lists on the page). Its layout is the approved picture (`docs/design/approved/following/`).
