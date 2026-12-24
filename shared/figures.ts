// Figures the server writes as the app does: the minus sign and a count. The rest are src/parts/text/figures.ts's.

/** The minus sign figures use, never a hyphen: `−4`. */
export const MINUS = "−";

/** A count or rank with thousands marked: `48,211`; a total below zero carries the minus sign, `−4`. */
export const count = (n: number) => n.toLocaleString("en-GB").replace("-", MINUS);
