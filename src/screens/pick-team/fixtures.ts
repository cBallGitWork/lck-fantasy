// Pick Team's own made-up data, built on the shared Week 3 file (src/fixtures/week3.ts), at the
// preview's moment (src/fixtures/weeks.ts, NOW): Week 4's team, picked while Week 3 is played. Prices,
// form, owned %, season points and each series' points are Stats' (src/fixtures/players.ts).

import { last3PlayedBy, rankAmong } from "../../fixtures/players";
import { BUFF_DOES, COMPETITION, SIGNED_IN, PICK_TEAM_SQUAD, playerId, statsOf, WEEK4_DEADLINE, WEEK4_SERIES, WEEK5_DEADLINE, type PickTeamPick, type Series } from "../../fixtures/week3";
import { weekLine, type DeadlineAt } from "../../parts";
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
  /** His figures, each with its rank; null until the server keeps them (#678). */
  stats: PickStats | null;
  /** The admin's flag and its note: `Not starting` `Wed`. */
  news?: { flag: string; note: string };
}

/** A player's figures this season, as his card shows them. */
export interface PickStats {
  /** The group his form, owned and season rank among, said once over the ranks: `10 mids`. */
  among: string;
  form: number;
  formRank: number;
  ownedPct: number;
  ownedRank: number;
  season: number;
  seasonRank: number;
  /** His points in each of his last three series, oldest first. */
  last3: readonly number[];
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
  /** `Split 1 Week 4`. */
  week: string;
  players: Record<string, PickPlayer>;
  /** The week's series; none where the server has none to give. */
  series: readonly Series[];
  /** This week's deadline, the one Save is for, as the data gives it at the preview's moment. */
  deadline: DeadlineAt & { countdown: string };
  /** The next gameweek's: the countdown turns to it once this week's passes (spec/12). None after the season's last. */
  nextDeadline: DeadlineAt | null;
  buffs: readonly PickBuffInfo[];
}


/** His points in his last three series, oldest first (spec/12, the player card's front): every page's, T1 v DK so far. */
const last3Of = (name: string): number[] => last3PlayedBy(name).map((s) => s.points);

/** Each player's card words, by name; his ranks are among his role in Stats (form is season points over the weeks, so it ranks as they do). */
const CARDS: Record<string, Pick<PickStats, "among"> & Pick<PickPlayer, "priceMove" | "news">> = {
  Zeus: { among: "10 tops" },
  Canyon: { among: "10 junglers" },
  Faker: { priceMove: 0.5, among: "10 mids" },
  Ruler: { among: "10 bots" },
  Delight: { among: "10 supports" },
  Siwoo: { among: "10 tops", news: { flag: "Not starting", note: "Wed" } },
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
      form: p.form,
      formRank: byPoints,
      ownedPct,
      ownedRank: rankAmong(p.name, (o) => o.ownedPct),
      season: points,
      seasonRank: byPoints,
      last3: last3Of(p.name),
    },
    ...head,
  };
};

export const PICK_TEAM_DATA: PickTeamData = {
  account: SIGNED_IN,
  week: weekLine(COMPETITION, 4),
  players: Object.fromEntries(PICK_TEAM_SQUAD.map((p) => [playerId(p.name), player(p)])),
  series: WEEK4_SERIES,
  deadline: WEEK4_DEADLINE,
  nextDeadline: WEEK5_DEADLINE,
  buffs: [
    { name: "Bench Boost", does: BUFF_DOES["Bench Boost"], here: "benchBoost" },
    { name: "Double Captain", does: BUFF_DOES["Double Captain"], here: "doubleCaptain" },
    { name: "Coach Diff", does: BUFF_DOES["Coach Diff"], here: "coachMultiplier" },
  ],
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

/** The three states the picture folder draws. */
export const PICK_TEAM_STATES: Record<"rift" | "cards" | "swap", PickState> = {
  /** 1440.png: Rift view, Faker tapped (Bdd lit to swap with him), no changes. */
  rift: { saved: SAVED_TEAM, draft: SAVED_TEAM, view: "rift", selected: "faker" },
  /** 1440-cards.png: Card view, Faker tapped. */
  cards: { saved: SAVED_TEAM, draft: SAVED_TEAM, view: "cards", selected: "faker" },
  /** 1440-swap.png: Siwoo, the Flex, tapped (Zeus and both bench players lit), Bench Boost on and unsaved. */
  swap: { saved: SAVED_TEAM, draft: { ...SAVED_TEAM, buff: "benchBoost" }, view: "rift", selected: "siwoo" },
};
