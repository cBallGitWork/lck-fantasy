import { WORDS } from "../words";
import { Placeholder } from "./Placeholder";
import { SponsorNote } from "./SponsorNote";

/** The side column's sponsor slot, then `All sponsors are made up.`: the foot of every side column that shows one. */
export function SideSponsor() {
  return (
    <>
      <Placeholder word={WORDS.sponsor} height="sponsorH" />
      <SponsorNote />
    </>
  );
}
