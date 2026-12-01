# Scoring backtest: the table the game loads, 1 Dec 2026

This is the saved backtest for the scoring table in `data/lck/season-2027.json` (`settings.scoring`), the table
[spec/05](../../spec/05-scoring.md) sets out (SC-026). Craig, 1 Dec 2026: each scoring table gets a saved backtest
report in `docs/research` before it goes live; nothing in the app blocks a load.

- **Scored by** the game's own code (`convex/scoring`), with the table read from the season file and a series
  scoring its best 2 games, through [`backtest/loaded-table.ts`](backtest/loaded-table.ts) (its header says how to
  run it). `backtest/score.py` can't score this table: it hardcodes the 11 Nov draft and has no solo kills or
  steals.
- **Data:** the LCK's 2026 rows in `data/lck/2026/oe-2026-lck.csv` (Oracle's Elixir), with solo kills and steals
  from `data/lck/2026/leaguepedia-2026-lck.json.gz` (Leaguepedia's match data), joined as the loaders join them.
  The unplaced game is DK v Gen.G on 1 Aug: a game 2 with no game 1.
- **Earlier reports** ([scoring-backtest-2026.md](scoring-backtest-2026.md), [backtest/tables.md](backtest/tables.md))
  test the 11 Nov draft (1 point per 3 kills and assists), not this table.

## Findings

- Every role is within 8% of the others per series. Supports are lowest at 4.94, bots highest at 5.34.
- The coach scores 4.42 a series, a little under the lowest role, as spec/05 asks.
- Longer series score a little more (r 0.14).
- Gen.G have all 5 players in the top 10. Craig's team rule of 12 Nov flags this: 5 from one team in the top 20
  is fine, but a full team in the top 10 is a problem. The table stays as it is until Craig says otherwise.

## Run

LCK 2026 (Cup and Rounds 1-4): 502 games, 187 series, 1 game unplaced; 5,010 player-games; every game joined to
its Leaguepedia page.

### Points per series, by role: mean (sd) [90th pct]

| role | series | mean (sd) [p90] |
|---|---|---|
| top | 374 | 5.07 (3.44) [10] |
| jungle | 374 | 5.24 (3.62) [10] |
| mid | 375 | 5.32 (3.56) [10] |
| bot | 374 | 5.34 (3.63) [10] |
| support | 384 | 4.94 (3.08) [9] |
| coach | 374 | 4.42 (3.59) [9] |

### Each line's share of player points (all games)

| line | points | per game |
|---|---|---|
| assists | 4836 | 0.97 |
| kills | 4002 | 0.80 |
| goldLeadAt | 2503 | 0.50 |
| soloKill | 811 | 0.16 |
| firstBlood | 501 | 0.10 |
| deathless | 480 | 0.10 |
| steal | 128 | 0.03 |
| multikill | 61 | 0.01 |
| deaths | -3011 | -0.60 |

### Game length

Pearson r between a player's series points and the series' longest game, in minutes: 0.14.

### Top 20 by points per series (10 series or more)

| # | player | team | role | series | per series |
|---|---|---|---|---|---|
| 1 | Zeka | Hanwha Life Esports | mid | 36 | 7.58 |
| 2 | Peyz | T1 | bot | 39 | 7.49 |
| 3 | Chovy | Gen.G | mid | 38 | 7.34 |
| 4 | Kiin | Gen.G | top | 38 | 7.18 |
| 5 | Ruler | Gen.G | bot | 38 | 7.08 |
| 6 | Canyon | Gen.G | jungle | 38 | 6.84 |
| 7 | Zeus | Hanwha Life Esports | top | 36 | 6.33 |
| 8 | Keria | T1 | support | 39 | 6.31 |
| 9 | Delight | Hanwha Life Esports | support | 34 | 6.29 |
| 10 | Duro | Gen.G | support | 38 | 6.26 |
| 11 | Oner | T1 | jungle | 38 | 5.97 |
| 12 | ShowMaker | Dplus Kia | mid | 42 | 5.95 |
| 13 | Kanavi | Hanwha Life Esports | jungle | 36 | 5.86 |
| 14 | Smash | Dplus Kia | bot | 42 | 5.83 |
| 15 | Career | Dplus Kia | support | 42 | 5.83 |
| 16 | Doran | T1 | top | 39 | 5.69 |
| 17 | Aiming | KT Rolster | bot | 32 | 5.66 |
| 18 | Lucid | Dplus Kia | jungle | 41 | 5.59 |
| 19 | Bdd | KT Rolster | mid | 38 | 5.55 |
| 20 | GIDEON | HANJIN BRION | jungle | 35 | 5.54 |

Most from one team in the top 10: 5 (Gen.G). Roles in the top 20: jungle 5, mid 4, bot 4, support 4, top 3.
