// Pick Team's own made-up data, built on the shared Week 3 file (src/fixtures/week3.ts), at the
// preview's moment (src/fixtures/weeks.ts, NOW): Week 4's team, picked while Week 3 is played. Prices,
// owned %, season points and each series' points are Stats' (src/fixtures/players.ts).

import { last3PlayedBy, rankAmong } from "../../fixtures/players";
import { BUFF_DOES, SIGNED_IN, PICK_TEAM_SQUAD, playerId, REMAKE, statsOf, WEEK4_DEADLINE, WEEK4_SERIES, WEEK5_DEADLINE, type PickTeamPick } from "../../fixtures/week3";
import { opponent } from "../../fixtures/series";
import type { Countdown, DeadlineAt, TransferBuff } from "../../parts";
import type { Mark, PersonRole, SquadSlot } from "../../rift";
import type { PickBuff, PickState, PickTeam } from "./model";

/** A squad member with what his card shows (spec/12, The player card). */
export interface PickPlayer {
  id: string;
  name: string;
  /** His team's code. */
  team: string;
  role: PersonRole;
  priceM: number;
  /** His last price move in m; absent before it first moves. */
  priceMove?: number;
  /** His figures, each with its rank; null where nobody by him is in the season's figures. */
  stats: PickStats | null;
  /** The admin's flag and its note: `Not starting` `Wed`. */
  news?: { flag: string; note: string };
}

/** A player's figures this season, as his card shows them. */
export interface PickStats {
  /** The group his owned and season rank among, said once over the ranks: `10 mids`. */
  among: string;
  /** Owned is none before the first deadline, season none before his first game. */
  ownedPct: number | null;
  ownedRank: number | null;
  season: number | null;
  seasonRank: number | null;
  /** His points in each of his last three series, oldest first, and the side he played where the data names it; on the server read as he is tapped. */
  last3?: readonly { opponent?: string; points: number }[];
}

/** One of the week's series: its day and time in the manager's zone, and its two sides' codes. */
export interface PickSeries {
  id: string;
  day: string;
  local: string;
  home: string;
  away: string;
}

/** A buff's box: name, one line (spec/06), the week it was played in, if it was, and the buff it plays. */
export interface PickBuffInfo {
  name: string;
  does: string;
  /** The week it was played this split; one of each a split (spec/06). */
  playedWeek?: number;
  here: PickBuff;
}

/** Everything the page shows that the backend will feed. */
export interface PickTeamData {
  /** The manager's team name, for the account menu. */
  account: string;
  /** The gameweek the team is picked for: the head says `Week 4`, the series `Week 4 series`. */
  weekNumber: number;
  players: Record<string, PickPlayer>;
  /** The week's series; none where the server has none to give. */
  series: readonly PickSeries[];
  /** This week's deadline, the one Save is for, as the data gives it at the preview's moment. */
  deadline: DeadlineAt & { countdown: string; left?: Countdown };
  /** The next gameweek's: the countdown turns to it once this week's passes (spec/12). None after the season's last. */
  nextDeadline: DeadlineAt | null;
  buffs: readonly PickBuffInfo[];
  /** Remake and Limitless, played on Transfers: shown here all the same, with where each stands (Craig, 28 Dec 2026). */
  onTransfers: readonly TransferBuff[];
  /** While a split's last week is played, the next split's wiped team is locked till its transfers open, this day:
   *  nothing changes and Save is off (spec/03, Between the splits). */
  shutTill?: string;
}


/** His points in his last three series, oldest first (spec/12, the player card's front): every page's, T1 v DK so far. */
const last3Of = (name: string, team: string) => last3PlayedBy(name).map(({ series, points }) => ({ opponent: opponent(series, team), points }));

/** Each player's card words, by name; his ranks are among his role in Stats. */
const CARDS: Record<string, Pick<PickStats, "among"> & Pick<PickPlayer, "priceMove" | "news">> = {
  Zeus: { among: "10 tops" },
  Canyon: { among: "10 junglers" },
  Faker: { priceMove: 0.5, among: "10 mids" },
  Ruler: { among: "10 bots" },
  Delight: { among: "10 supports" },
  Siwoo: { among: "10 tops", news: { flag: "Not starting", note: "Wed 20 Jan" } },
  kkOma: { among: "10 coaches" },
  Bdd: { among: "10 mids" },
  Cuzz: { among: "10 junglers" },
};

const player = (p: PickTeamPick): PickPlayer => {
  const card = CARDS[p.name];
  if (!card) throw new Error(`No card figures for ${p.name}`);
  const { among, ...head } = card;
  const { ownedPct, points } = statsOf(p.name);
  const byPoints = rankAmong(p.name, (o) => o.points);
  return {
    id: playerId(p.name),
    name: p.name,
    team: p.team,
    role: p.role,
    priceM: p.priceM,
    stats: {
      among,
      ownedPct,
      ownedRank: rankAmong(p.name, (o) => o.ownedPct),
      season: points,
      seasonRank: byPoints,
      last3: last3Of(p.name, p.team),
    },
    ...head,
  };
};

export const PICK_TEAM_DATA: PickTeamData = {
  account: SIGNED_IN,
  weekNumber: 4,
  players: Object.fromEntries(PICK_TEAM_SQUAD.map((p) => [playerId(p.name), player(p)])),
  series: WEEK4_SERIES,
  deadline: WEEK4_DEADLINE,
  nextDeadline: WEEK5_DEADLINE,
  buffs: [
    { name: "Double Captain", does: BUFF_DOES["Double Captain"], here: "doubleCaptain" },
  ],
  onTransfers: [{ ...REMAKE, state: { kind: "available" } }],
};

const markOf = (mark: Mark) => {
  const p = PICK_TEAM_SQUAD.find((x) => x.mark === mark);
  if (!p) throw new Error(`No ${mark} in the Pick Team squad`);
  return playerId(p.name);
};

/** Baron Steal FC's saved team at the picture's moment. */
export const SAVED_TEAM: PickTeam = {
  slots: Object.fromEntries(PICK_TEAM_SQUAD.map((p) => [p.slot, playerId(p.name)])) as Record<SquadSlot, string>,
  captain: markOf("C"),
};

/** The states the page opens in, in dev. */
export const PICK_TEAM_STATES: Record<"pick" | "slots" | "swap", PickState> = {
  /** Rift view, as a first visit opens: Faker tapped (Bdd lit to swap with him), no changes. */
  pick: { saved: SAVED_TEAM, draft: SAVED_TEAM, view: "rift", selected: "faker" },
  /** 1440-list.png: List view, Faker tapped (Bdd framed to swap with him), no changes. */
  slots: { saved: SAVED_TEAM, draft: SAVED_TEAM, view: "slots", selected: "faker" },
  /** Mid-swap in Rift view: Siwoo, the Flex, tapped (Zeus and both bench players lit), Double Captain on and unsaved, its second C landed on Ruler. */
  swap: { saved: SAVED_TEAM, draft: { ...SAVED_TEAM, buff: "doubleCaptain", secondCaptain: "ruler" }, landed: "ruler", view: "rift", selected: "siwoo" },
};
