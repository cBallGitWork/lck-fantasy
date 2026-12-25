// A typed team name, league name or hangul banner as a reader sees it (spec/09, Signing up; spec/12, Settings):
// the same rules for sign-up, Settings and the server.

/** Spaces of every kind, and characters that draw nothing, such as a zero-width space. */
const INVISIBLE = /[\p{White_Space}\p{Default_Ignorable_Code_Point}]/gu;

/** Characters that draw nothing, and aren't a space. */
const DRAWS_NOTHING = /\p{Default_Ignorable_Code_Point}/gu;

/** Line breaks of every kind: Windows', Unix's, and Unicode's own line and paragraph separators. */
const LINE_BREAK = /\r\n|[\n\v\f\r\x85\p{Zl}\p{Zp}]/gu;

/** An emoji with its skin tone, its colour form or a region's flag tags. */
const EMOJI = "\\p{Extended_Pictographic}(?:\\p{Emoji_Modifier}|\\uFE0F)?(?:[\\u{E0020}-\\u{E007E}]+\\u{E007F})?";

/** One character as the eye sees it: a country's flag, a keycap, up to four emoji joined as one (a family), or any other. */
const CHARACTER = new RegExp(`\\p{Regional_Indicator}{2}|[0-9#*]\\uFE0F?\\u20E3|${EMOJI}(?:\\u200D${EMOJI}){0,3}|.`, "gsu");

/** A name with nothing visible in it counts as empty: spaces alone, or zero-width spaces. */
export const isBlankName = (name: string) => name.replace(INVISIBLE, "") === "";

/** Its characters, composed: hangul typed or pasted as its letters (NFD) is one per syllable, and an emoji or a flag is
 *  one (Craig, 8 Dec 2026). */
const characters = (name: string): string[] => name.normalize("NFC").match(CHARACTER) ?? [];

/** Characters as a reader counts them, one per hangul syllable, emoji or flag. */
export const nameLength = (name: string) => characters(name).length;

/** The name, composed, cut to `max` characters, so never mid-syllable or mid-emoji. */
export const capName = (name: string, max: number) => characters(name).slice(0, max).join("");

/** A name as it is kept (Craig, 9 Dec 2026): a line break is a space, and a character that draws nothing on its own is
 *  removed, so a name that looks blank is empty. One inside an emoji, as in a family, stays. Composed and trimmed. */
export const cleanName = (name: string) =>
  characters(name.replace(LINE_BREAK, " "))
    .filter((character) => character.replace(DRAWS_NOTHING, "") !== "")
    .join("")
    .trim();
