// What a week's buff does on the profile, read from the season's data by the buff's effect: a buff's name is a
// competition's data and never tested (CLAUDE.md, Decided).
import { BUFF_EFFECTS, captainTakes, type BuffEffect, type PlayedBuff } from "../../../convex/squads/buffs";
import { SEASON_DATA } from "../../../shared/region";
import { CAPTAIN_MULTIPLIER } from "../../fixtures/week3";

/** The buff a week names, as scoring reads it: its effect and its multiplier; nothing for a name the season hasn't. */
function playedBuff(name: string | undefined): PlayedBuff | null {
  const buff = SEASON_DATA.settings.buffs.find((one) => one.name === name);
  const effect = BUFF_EFFECTS.find((one) => one === buff?.effect);
  if (!buff || !effect) return null;
  return buff.multiplier === undefined ? { effect } : { effect, multiplier: buff.multiplier };
}

/** A buff's effect by its name: its icon is drawn by it, and Bench Boost is known by it. */
export const buffEffect = (name: string | undefined): BuffEffect | undefined => playedBuff(name)?.effect;

/** What each Captain's points are multiplied by in a week, by scoring's own rule (spec/04, spec/06). */
export const captainTimes = (buff: string | undefined) => captainTakes(playedBuff(buff), CAPTAIN_MULTIPLIER);
