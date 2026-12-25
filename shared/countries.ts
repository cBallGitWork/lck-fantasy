// The countries a manager picks from at sign-up (spec/09, Signing up): a fixed list, so one country is one league (Craig,
// 8 Dec 2026), named once for the screen and the server. Where the visitor is comes from the browser's time zone, not its
// language (Craig, 9 Dec 2026).
import countryData from "../data/countries.json";

const BY_CODE: Readonly<Record<string, string>> = countryData.countries;

/** Every country sign-up offers, by name, in the order the list shows them. */
export const COUNTRIES: readonly string[] = Object.values(BY_CODE);

/** Whether `country` is one the list offers. */
export const isCountry = (country: string) => COUNTRIES.includes(country);

/** `Intl.Locale`'s table of a country's time zones, which the browser holds; one too old for it hasn't the call. */
type LocaleZones = Intl.Locale & { getTimeZones?: () => string[] | undefined };

/** A zone by the one name `getTimeZones` gives it (`Asia/Kolkata` is also `Asia/Calcutta`); undefined for no zone at all. */
function sameName(zone: string): string | undefined {
  try {
    return new Intl.DateTimeFormat("en", { timeZone: zone }).resolvedOptions().timeZone;
  } catch {
    return undefined; // Not a time zone, so in no country.
  }
}

/** The country a time zone is in, such as United Kingdom for `Europe/London`; "" for one in none, as `UTC` is, and where the
 *  browser can't say, so the visitor chooses. A Korean speaker in London gets United Kingdom. */
export function countryOfZone(zone: string | undefined): string {
  if (zone === undefined) return "";
  const names = [zone, sameName(zone)];
  const zonesOf = (code: string) => (new Intl.Locale(`und-${code}`) as LocaleZones).getTimeZones?.() ?? [];
  return Object.entries(BY_CODE).find(([code]) => zonesOf(code).some((one) => names.includes(one)))?.[1] ?? "";
}
