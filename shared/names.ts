// A typed team name, league name or hangul banner as a reader sees it (spec/09, Signing up; spec/12,
// Settings): the same rules for sign-up, Settings and the server.

/** Spaces of every kind, and characters that draw nothing, such as a zero-width space. */
const INVISIBLE = /[\p{White_Space}\p{Default_Ignorable_Code_Point}]/gu;

/** Characters that draw nothing, and aren't a space. */
const DRAWS_NOTHING = /\p{Default_Ignorable_Code_Point}/gu;

/** Line breaks of every kind: Windows', Unix's, and Unicode's own line and paragraph separators. */
const LINE_BREAK = /\r\n|[\n\v\f\r\x85\p{Zl}\p{Zp}]/gu;

/** A name with nothing visible in it counts as empty: spaces alone, or zero-width spaces. */
export const isBlankName = (name: string) => name.replace(INVISIBLE, "") === "";

/** Characters as the eye sees them, composed: hangul typed or pasted as its letters (NFD) is one
 *  per syllable, and an emoji or a flag is one (Craig, 8 Dec 2026). */
const characters = (name: string) =>
  [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(name.normalize("NFC"))].map((part) => part.segment);

/** Characters as a reader counts them: one per hangul syllable, emoji or flag. */
export const nameLength = (name: string) => characters(name).length;

/** The name, composed, cut to `max` characters, so never mid-syllable or mid-emoji. */
export const capName = (name: string, max: number) => characters(name).slice(0, max).join("");

/** A name as it is kept (Craig, 9 Dec 2026): a line break becomes a space and a character that
 *  draws nothing on its own is removed, so a name that looks blank is empty. One that joins an
 *  emoji, as in a family or a flag, stays with it. Composed and trimmed. */
export const cleanName = (name: string) =>
  characters(name.replace(LINE_BREAK, " "))
    .filter((character) => character.replace(DRAWS_NOTHING, "") !== "")
    .join("")
    .trim();
