import { useParams } from "@tanstack/react-router";
import { NoSuchPage, weekInPath } from "../../parts";
import { helpGo, PATHS, PRICES_RULE, type Go } from "../../paths";
import { PriceChangesPage } from "./PriceChangesPage";
import type { PriceWeek } from "./types";
import { WORDS } from "./words";

/** The weeks with prices, by number. */
type Weeks = ReadonlyMap<number, PriceWeek>;

/** The week a path names: `/price-changes` the latest, `/price-changes/4` Week 4; undefined for one `weeks` doesn't hold. */
export const weekOf = (param: string | undefined, weeks: Weeks) => weekInPath(param, weeks, Math.max(...weeks.keys()));

/** The week's ‹ and ›: the week with prices before and after it, by its address (`/price-changes/3`); none past either end. */
export function weekNav(week: number, weeks: Weeks): { prev?: Go; next?: Go } {
  const numbers = [...weeks.keys()].sort((a, b) => a - b);
  const at = numbers.indexOf(week);
  const go = (n: number | undefined): Go | undefined => (n === undefined ? undefined : { to: PATHS.priceChangesWeek, params: { week: String(n) } });
  return { prev: go(numbers[at - 1]), next: go(numbers[at + 1]) };
}

/** The week the address names among `weeks`, or `No price changes for this week`. */
export function PriceWeeks({ account, hasSquad, weeks }: { account: string | null; hasSquad: boolean; weeks: Weeks }) {
  const { week: param } = useParams({ strict: false });
  const week = weekOf(param, weeks);
  const data = week === undefined ? undefined : weeks.get(week);
  if (week === undefined || !data) return <NoSuchPage screen="price-changes" active="stats" account={account} title={WORDS.noWeek} />;
  return <PriceChangesPage account={account} hasSquad={hasSquad} week={data} {...weekNav(week, weeks)} howPricesMove={helpGo(PRICES_RULE)} />;
}
