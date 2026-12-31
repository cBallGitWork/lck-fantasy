// A player's legal name on his card's head (spec/12, Header): Leaguepedia's romanised one, family name first
// (`Lee Sang-hyeok`), from his region's file, data/<region>/legal-names.json. Anyone it has no name for shows none.

import lckLegalNames from "../data/lck/legal-names.json";
import { REGION_KEY, type RegionKey } from "./region";

/** Each region's legal names file. The LEC has none yet: Leaguepedia writes its names given name first. */
const LEGAL_NAME_FILES: Partial<Record<RegionKey, { names: Record<string, string> }>> = { lck: lckLegalNames };

/** A region's legal names, by handle in lower case, from its own file, so a handle in another region never takes
 *  one; a region with no file has none. */
export const legalNamesOf = (region: RegionKey): ReadonlyMap<string, string> =>
  new Map(Object.entries(LEGAL_NAME_FILES[region]?.names ?? {}).map(([handle, name]) => [handle.toLowerCase(), name]));

const LEGAL_NAMES = legalNamesOf(REGION_KEY);

/** `handle`'s legal name in the site's region, in any case, as a page's id is in lower; none where its file has none. */
export const legalNameOf = (handle: string): string | undefined => LEGAL_NAMES.get(handle.toLowerCase());
