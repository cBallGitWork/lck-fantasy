import { useParams } from "@tanstack/react-router";
import { SAMPLE_MANAGER } from "../../fixtures/week3";
import { Empty, PageFrame, weekInPath, weekSteps } from "../../parts";
import { helpGo, PATHS, PRICES_RULE, type Go } from "../../paths";
import { FIRST_PRICE_WEEK, LATEST_PRICE_WEEK, PRICE_WEEKS } from "./fixtures";
import { PriceChangesPage } from "./PriceChangesPage";
import { WORDS } from "./words";

/** The week a path names: `/price-changes` the latest, `/price-changes/4` Week 4; undefined for any other. */
export const weekOf = (param: string | undefined) => weekInPath(param, PRICE_WEEKS, LATEST_PRICE_WEEK);

/** The week's ‹ and ›: the week in the path (`/price-changes/3`); none before the first week with prices or past the latest. */
export const weekNav = (week: number) =>
  weekSteps(week, LATEST_PRICE_WEEK, (n): Go => ({ to: PATHS.priceChangesWeek, params: { week: String(n) } }), FIRST_PRICE_WEEK);

/** The Price changes routes, `/price-changes` and `/price-changes/$week`, on made-up weeks until the backend feeds them. */
export function PriceChangesScreen() {
  const { week: param } = useParams({ strict: false });
  const week = weekOf(param);
  const data = week === undefined ? undefined : PRICE_WEEKS.get(week);
  if (week === undefined || !data)
    return (
      <PageFrame screen="price-changes" active="stats" account={SAMPLE_MANAGER.teamName}>
        <Empty title={WORDS.noWeek} />
      </PageFrame>
    );
  return <PriceChangesPage week={data} {...weekNav(week)} howPricesMove={helpGo(PRICES_RULE)} />;
}
