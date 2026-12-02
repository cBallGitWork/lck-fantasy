// A typed team name or hangul banner as a reader sees it (spec/09, Signing up; spec/12, Settings):
// the same rules for sign-up, Settings and the server.

/** Spaces of every kind, and characters that draw nothing, such as a zero-width space. */
const INVISIBLE = /[\p{White_Space}\p{Default_Ignorable_Code_Point}]/gu;

/** A name with nothing visible in it counts as empty: spaces alone, or zero-width spaces. */
export const isBlankName = (name: string) => name.replace(INVISIBLE, "") === "";

/** Its characters, composed: hangul typed or pasted as its letters (NFD) is one per syllable. */
const characters = (name: string) => [...name.normalize("NFC")];

/** Characters as a reader counts them, one per hangul syllable. */
export const nameLength = (name: string) => characters(name).length;

/** The name, composed, cut to `max` characters, so never mid-syllable. */
export const capName = (name: string, max: number) => characters(name).slice(0, max).join("");
