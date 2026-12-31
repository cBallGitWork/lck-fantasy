// The pop-up's made-up data where there is no server: the approved pictures' figures, and the rows of teams a stage can have.
import { regionTeams } from "../../parts";
import { REGION_KEY } from "../../../shared/region";
import { WON_PER_M } from "../../../shared/money";
import type { PopupData } from "./types";

/** Each picture's six teams, best seed first, then the region's others. */
const SEEDS: readonly string[] = { lck: ["GEN", "T1", "HLE", "DK", "KT", "BFX"], lec: ["G2", "KC", "MKOI", "FNC", "VIT", "GX"] }[REGION_KEY];
const EVERY = [...SEEDS, ...regionTeams.filter((team) => !SEEDS.includes(team))];
const seeds = (count: number) => EVERY.slice(0, count);

const PLAYOFFS: PopupData = {
  stage: "Playoffs",
  teams: seeds(6),
  shirt: EVERY[1]!,
  budget: { now: 110 * WON_PER_M, was: 100 * WON_PER_M },
  teamCap: { now: 3, was: 2 },
  freeTransfers: 1,
  remake: { name: "Remake", played: false },
  deadline: { lck: "Sat 1 Aug 8:45am", lec: "Sat 27 Feb 3:45pm" }[REGION_KEY],
};

/** Every state dev opens over Home (`/?state=playoffs`): the picture's, no teams known yet, and each number of teams that must fit. */
export const POPUP_STATES: Record<string, PopupData> = {
  playoffs: PLAYOFFS,
  "playoffs-no-teams": { ...PLAYOFFS, stage: "Road to MSI", teams: null, freeTransfers: 0, remake: { name: "Remake", played: true } },
  "playoffs-four": { ...PLAYOFFS, stage: "Play-In", teams: seeds(4) },
  "playoffs-five": { ...PLAYOFFS, stage: "Road to MSI", teams: seeds(5) },
  "playoffs-eight": { ...PLAYOFFS, teams: seeds(8) },
  "playoffs-ten": { ...PLAYOFFS, teams: seeds(10) },
};
