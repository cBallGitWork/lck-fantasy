import { cx, DIVISION_NUMERAL, NONE, TierCrest, tierInk, tierName } from "../../parts";
import { tierFloors, tiersUp, type HelpData } from "./facts";
import { TIER_HEAD, tierFloorLine } from "./words";

/** A tier's cut-off at a division, or a dash where the tier has no such step. */
const cutOff = (tops: readonly number[], division: number) => tops[division] ?? NONE;

/**
 * Ranks (What binds 12 and 18). The places the top tiers hold however few play, from the cut-offs (spec/08), then
 * on a desk the ten tier crests in one row, Iron to Challenger, each over its name and a bar of its colour, then a
 * row a division. On a narrow window a row a tier: its bar, crest, name and four figures.
 */
export function TiersTable({ data }: { data: HelpData }) {
  const tiers = tiersUp(data.tiers).map((row) => ({ ...row, name: tierName({ tier: row.tier, division: null }) }));
  const floors = tierFloorLine(tierFloors(data.tiers));
  return (
    <>
      {floors && <p className="help__p">{floors}</p>}
      <table className="help__tiers">
        <thead>
          <tr>
            <th>{TIER_HEAD}</th>
            {tiers.map(({ tier, name }) => (
              <th key={tier}>
                <span className="help__tier">
                  <TierCrest tier={tier} home className="help__crest" />
                  <b>{name}</b>
                  <i className={cx("help__tier-bar", tierInk(tier))} />
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DIVISION_NUMERAL.map((numeral, division) => (
            <tr key={numeral}>
              <th>{numeral}</th>
              {tiers.map(({ tier, tops }) => (
                <td key={tier} className="num">
                  {cutOff(tops, division)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <table className="help__tier-rows">
        <thead>
          <tr>
            <th className="help__tier-rows-head">{TIER_HEAD}</th>
            {DIVISION_NUMERAL.map((numeral) => (
              <th key={numeral}>{numeral}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tiers.map(({ tier, name, tops }) => (
            <tr key={tier}>
              <td className={cx("help__tier-bar", tierInk(tier))} />
              <td className="help__tier-crest">
                <TierCrest tier={tier} home className="help__crest" />
              </td>
              <th className="help__tier-name">{name}</th>
              {DIVISION_NUMERAL.map((numeral, division) => (
                <td key={numeral} className="num">
                  {cutOff(tops, division)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
