# Shirts

Flol's shirt for each of the ten LCK teams: a soccer kit drawn as FPL's are, nearly front-on with a slight turn, each leaning into one thing fans know the team for. The files the app draws are [data/lck/shirts/](../../../../data/lck/shirts/).

**Approved:** Craig, 16 Nov 2026: "redesign shirts, they are boring … like soccer jerseys", then "pick your favourite". Two designers drew all ten on a shared cut: A from each crest's idea ([crests](../crests/README.md)), B fresh from [docs/research/lck-team-logos-and-memes.md](../../../research/lck-team-logos-and-memes.md). Claude picked per team, all on A's cut.

| File | Shows |
|---|---|
| `1440.png`, `shirts.html` | The ten picks at 160, 56 and 28 |
| `before-and-now.png` | The ten on their tiles at 136, 66 and 46, before and after 31 Dec 2026 |
| `reds-before-and-now.png` | T1, KT and NS, before and after 1 Jan 2027 |
| `shirts-a.png`, `shirts-a.html` | Designer A's ten |
| `shirts-b.png`, `shirts-b.html` | Designer B's ten, on B's own cut |
| `base.html` | The first shared cut, before Craig's FPL reference |

## The picks

Every shirt has the Flol maker mark top left, a small crest top right and a made-up hangul sponsor word across the chest.

| Team | Leans into | Sponsor word | Designer |
|---|---|---|---|
| T1 | The fans' LED truck screen across the chest, no message | 트럭 | A |
| GEN | Tiger stripes clawing in from both sides | 어흥 | B |
| HLE | The chick 롤칰 hatching from an eggshell hem | 삐약 | A |
| DK | The Dpboong car: racing stripes, chequered hem and cuffs | 부릉 | A |
| KT | Rolster as a roller coaster: the track climbs, the cart drops | 꺄악! | B |
| DNS | The mad dogs: the shirt is a jaw, fangs top and bottom | 물어! | B |
| NS | A ramyun bowl, noodles and chopsticks | 후루룩 | B |
| KRX | 중꺾마: a heart cracked and stitched shut | 중꺾마 | B |
| BRO | A bro fist across the chest, taped cuffs | 브로 | A |
| BFX | The fox: a white fur bib, black paws for cuffs | 퍼리 | A |

## Where they show

Craig's rules (16 Nov 2026), held in [spec/13](../../../../spec/13-korean-touches.md#shirts-and-crests):

- A player in your squad on a pitch or lineup gets a shirt: the Rift, the bench, Home's lineup. Never under 24px.
- A team on its own gets a crest: fixtures, results, standings, the Series scorebug, the Teams tab, the coach, a supporter league.
- An empty portrait slot takes the crest until photos exist.
- A row a role icon already leads takes no team mark: Stats, the Transfers list, Live, feeds, history. Overruled, 30 Nov 2026 (Craig, "Yes to all"): player rows carry a crest beside the team bar (spec/13). The picture is to be redrawn.
- A colour fill only where a crest won't fit, as Live's stream scorebug.

## Rights

Our own drawings: no real kit, logo or sponsor copied. The sponsor words are made up.

**Changed, 31 Dec 2026:** Craig asked "the background sometimes blends in, do they need a shadow etc, does the text need to be bigger on the shirts?", saw a white line and bigger words drawn, and said "Yes, build them all". The line is [plate.md](../../plate.md)'s rule 7. The words are 43% to 82% bigger, each redrawn to its chest; the words, colours and patterns are the same. BRO's fist is a little deeper to hold its word, and DK's and KRX's words have a wider edge where they cross the stripes and the crack. `1440.png` and `shirts.html` are redrawn with them; `shirts-a` and `shirts-b` stay as they were.

**Changed, 1 Jan 2027:** Craig said of the LCK "we ahve threed mainly reds, could change one of them", saw KT in white and NS in black, each as its 2026 shirt, and said "Yes, build and open". T1 stays red; all three keep the red tile and bar. Patterns and words are the same. `1440.png` and `shirts.html` show the older red pair.
