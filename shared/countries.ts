// The countries a manager picks from at sign-up (spec/09, Signing up): a fixed list, so one country
// is one league (Craig, 8 Dec 2026), named once for the screen and the server. Where the visitor is
// comes from the browser's time zone, not its language (Craig, 9 Dec 2026).
import { getCountryForTimezone } from "countries-and-timezones";
import countryData from "../data/countries.json";

const BY_CODE: Readonly<Record<string, string>> = countryData.countries;

/** Every country sign-up offers, by name, in the order the list shows them. */
export const COUNTRIES: readonly string[] = Object.values(BY_CODE);

/** Whether `country` is one the list offers. */
export const isCountry = (country: string) => COUNTRIES.includes(country);

/** The country a time zone is in, such as United Kingdom for `Europe/London`; "" when it is in none,
 *  as `UTC` is, or none the list offers. A Korean speaker in London gets United Kingdom. */
export function countryOfZone(zone: string | undefined): string {
  const code = zone === undefined ? undefined : getCountryForTimezone(zone)?.id;
  return (code !== undefined && BY_CODE[code]) || "";
}
