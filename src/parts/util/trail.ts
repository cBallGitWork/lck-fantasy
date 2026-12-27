import { PATHS } from "../../paths";

/** Which page stood at each step of this visit's history, so Back can leave a page in one press however many steps were taken on it. A reload starts it afresh. */
const trail: Record<number, string> = {};

/** The page an address is on: every week of Price changes is one page, as is every rule of Help. */
export const pageAt = (pathname: string) => (pathname.startsWith(`${PATHS.priceChanges}/`) ? PATHS.priceChanges : pathname);

/** Notes the page now shown at its step. */
export const leaveTrail = (step: number, pathname: string) => {
  trail[step] = pageAt(pathname);
};

/** How many steps back the last other page is; 0 where this page is the visit's first. A step not noted, from before a reload, counts as another page. */
export function stepsToOpener(step: number, pathname: string, noted: Readonly<Record<number, string>> = trail): number {
  for (let back = 1; back <= step; back += 1) if (noted[step - back] !== pageAt(pathname)) return back;
  return 0;
}
