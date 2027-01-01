// A player's or head coach's legal name on his card's head (spec/12, Header): Leaguepedia's romanised one, family name
// first (`Lee Sang-hyeok`), from his region's file, data/<region>/legal-names.json. Anyone it has no name for shows none.

import lckLegalNames from "../data/lck/legal-names.json";
import { REGION_KEY, type RegionKey } from "./region";

/** A legal names file: the rostered players' (`names`) and the season's head coaches' (`coaches`), each by handle. */
interface LegalNamesFile {
  names: Record<string, string>;
  coaches: Record<string, string>;
}

/** Each region's legal names file. The LEC has none yet: Leaguepedia writes its names given name first. */
const LEGAL_NAME_FILES: Partial<Record<RegionKey, LegalNamesFile>> = { lck: lckLegalNames };

/** Names by handle in lower case, as a page's id is. */
const byLowerHandle = (names: Record<string, string> = {}): ReadonlyMap<string, string> =>
  new Map(Object.entries(names).map(([handle, name]) => [handle.toLowerCase(), name]));

/** A region's players' legal names, by handle in lower case, from its own file, so a handle in another region never
 *  takes one; a region with no file has none. */
export const legalNamesOf = (region: RegionKey): ReadonlyMap<string, string> => byLowerHandle(LEGAL_NAME_FILES[region]?.names);

/** A region's head coaches' legal names, by handle in lower case, kept apart from its players' so a coach never takes a
 *  player's with the same handle. */
export const coachLegalNamesOf = (region: RegionKey): ReadonlyMap<string, string> => byLowerHandle(LEGAL_NAME_FILES[region]?.coaches);

const LEGAL_NAMES = legalNamesOf(REGION_KEY);
const COACH_LEGAL_NAMES = coachLegalNamesOf(REGION_KEY);

/** `handle`'s legal name in the site's region, in any case, as a page's id is in lower; none where its file has none. */
export const legalNameOf = (handle: string): string | undefined => LEGAL_NAMES.get(handle.toLowerCase());

/** The head coach `handle`'s legal name in the site's region, in any case; none where its file has none. */
export const coachLegalNameOf = (handle: string): string | undefined => COACH_LEGAL_NAMES.get(handle.toLowerCase());
