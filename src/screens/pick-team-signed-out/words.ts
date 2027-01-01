// The front door's words, named once. Every word a player reads on this screen lives here.

import type { SignUpShut } from "../../../convex/signIn/shut";
import { BREAK_WORDS, FIGHTING, HEADS } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import { LIST_WORDS, SQUAD_WORDS } from "../../rift";
import { opensOn } from "../transfers/words";

export const WORDS = {
  title: SCREEN_NAME.createTeam,
  /** Over the league whose link brought him here (spec/08). */
  joining: "Joining",
  picked: "Picked",
  bank: HEADS.bank,
  teamCap: "Team cap",
  reset: "Reset",
  /** In Reset's place once it is pressed, until the next pick: the squad back. */
  undo: "Undo",
  autoFill: "Auto-fill",
  save: SQUAD_WORDS.save,
  /** A bench player's place, in the sign-up windows' nine. */
  bench: HEADS.bench,
  /** Over the empty seven on a phone, between the splits. */
  squad: "Squad",
  /** What an empty Flex or bench place takes; an empty Flex is named Flex, as Pick Team names the slot. */
  anyRole: LIST_WORDS.anyRole,
  players: LIST_WORDS.players,
  /** The bar at the window's foot, for a screen reader. */
  saveLabel: "Save",
  pick: "Pick",
  remove: "Remove",
  /** The news once a pick goes in: `Zeus added`. */
  added: "added",
  /** Why Save team is off once all nine are in: `0.3m over`, the league's money sign in front. */
  over: "over",
  /** All nine in. */
  noRoom: "Squad's full. Remove a player first",
  oneCoach: "One coach only. Remove yours first",
  /** The sign-up sheets (spec/09, Signing up). */
  saveTitle: "Save your team",
  /** The Log in sheet's title (spec/09, Signing in again). */
  logIn: "Log in",
  /** The window a signed-out action opens (spec/12, Home): Log in, or Pick a team for someone new. */
  signedOutTitle: "Got a team?",
  pickATeam: "Pick a team",
  /** While the server's players are on their way. */
  loading: "Loading players",
  /** Once every stored deadline has passed, or before the season is loaded. */
  shut: "Sign-up is shut",
  /** Sign-up by invite only, for a visitor with none (Craig, 30 Dec 2026); the landing page says it too. */
  inviteOnly: "Opens in spring",
  noPassword: "No password is stored.",
  yourTeam: "Your team",
  teamName: "Team name",
  favouriteTeam: "Favourite team",
  country: "Country",
  chooseCountry: "Choose a country",
  /** Spec/09's sentence, its gameweek a week as the Glossary says a screen writes it:
   *  `Both lock when your first week starts: Wed 7:45am.` */
  lockAt: "Both lock when your first week starts:",
  /** The short sheet's lock line (spec/16): `You can't change your favourite team after your first deadline, Sat 4:45pm.` */
  lockAfterFirst: "You can't change your favourite team after your first deadline,",
  /** Why the short sheet's Save team is off. */
  nameYourTeam: "Name your team",
  pickFavourite: "Pick a favourite team",
  tickStart: "I'm 16 or over and accept the",
  terms: SCREEN_NAME.terms,
  and: "and",
  privacy: SCREEN_NAME.privacy,
} as const;

/** `Your LEC team`: the short sheet's title (spec/16). */
export const yourRegionTeam = (region: string) => `Your ${region} team`;

const AND = new Intl.ListFormat("en-GB", { type: "conjunction" });

/** `Only Top is left`, `Only Top and Coach are left`: why a pick is refused while the squad isn't full. */
export const onlyLeft = (places: readonly string[]) => `Only ${AND.format(places)} ${places.length === 1 ? "is" : "are"} left`;

/** `Alvaro added. Zest moved to Top`: a pick that took the place of one who moved up for him. */
export const addedFor = (name: string, moved: string, place: string) => `${name} ${WORDS.added}. ${moved} moved to ${place}`;

/** `5 to pick`: why Save team is off. */
export const toPick = (left: number) => `${left} to pick`;

/** `Continue with Google`. */
export const continueWith = (provider: string) => `Continue with ${provider}`;

/** The key pressed, while the browser leaves: `Opening Google`. */
export const opening = (provider: string) => `Opening ${provider}`;

/** `1 of 2`: the sign-up step. */
export const stepOf = (step: number) => `${step} of 2`;

/** Save team until sign-in is live: nothing is stored, and the squad stays kept. */
export const SAVE_NOT_LIVE = "Not saved. Sign-up isn't open yet. Your squad is kept in this browser.";

/** Continue with Google or Discord until its keys are set: no sign-in. */
export const SIGN_IN_NOT_OPEN = "Sign-in isn't open yet.";

/** Continue with Google or Discord when its sign-in fails. */
export const SIGN_IN_FAILED = "Couldn't log in. Try again.";

/** Back from a provider with no sign-in, by its id: called off there or, from Discord, an email that isn't verified (spec/09, Signing in again). */
export const UNFINISHED: Partial<Record<string, string>> = {
  google: "Not logged in. Try again, or use Discord.",
  discord: "Not logged in. Check your email is verified on Discord, or use Google.",
};

/** `Baron Steal FC is in. 화이팅!`, in the LEC `Baron Steal EU is in. FIGHTING!`: the one cheer on Save team (spec/09, spec/16). */
export const joinedCheer = (teamName: string) => `${teamName.trim()} is in. ${FIGHTING}`;

/** Why the server refused a new split's team, by its rule (convex/squads/weekStore.ts); the squad stays picked. Any other rule is a squad it can't take. */
export const NEW_TEAM_REFUSED = {
  signedOut: "Not saved. Log in again, then save.",
  deadlinePassed: "Not saved. The deadline has passed.",
  loading: "Not saved. Next week is loading.",
  notOpen: "Not saved. This week isn't open yet.",
  teamSaved: "Not saved. You've already saved a team for this split.",
} as const;
/** `Not saved. Transfers open 7 Jul 8:45am.`: between the splits. */
export const notSavedTill = (when: string) => `Not saved. ${opensOn(when)}.`;
/** `Picking opens 15 Jul 8:45am`: under Sign-up is shut in a split's last days, before the next split's picking opens. */
export const pickingOpens = (when: string) => `${BREAK_WORDS.pickingOpens} ${when}`;
/** Under Sign-up is shut, by why it is (convex/signIn/frontDoor.ts, `SignUpShut`; #1224): weeks still to come, a split or a
 *  stage's, or the season over. The landing page says it too, in its key's place. */
export const SHUT_LINE: Record<SignUpShut, string> = {
  weeks: "It opens again once the next weeks are added.",
  season: "It opens again before the next season.",
};
export const CHECK_SQUAD ="Not saved. Check your squad and try again.";

/** Why the server refused Save team, by its rule (convex/signIn/store.ts). The squad stays kept, unless
 *  the account already has a team: then the page takes it to Pick Team (spec/09, Signing in again). */
export const SAVE_REFUSED = {
  signedOut: "Not saved. Sign in first. Your squad is kept in this browser.",
  seasonOver: "Not saved. The season's last deadline has passed.",
  weeksToCome: "Not saved. Sign-up is shut until the next weeks are added.",
  hasTeam: "Not saved. This account already has a team.",
  noManager: "Not saved. Sign up first. Your squad is kept in this browser.",
  closed: "Not saved. Sign-up is by invite only. Got one? Open its link.",
  noInvite: "Not saved. That invite link doesn't work. Ask for a new one.",
  inviteUsed: "Not saved. That invite link has been used. Ask for a new one.",
  signUp: "Not saved. Check your squad and answers, then try again.",
} as const;

/** `Not saved. You're ₩0.3m over at today's prices. Make a swap.`: a deadline moved prices since the pick (spec/09). */
export const overAtToday = (over: string) => `Not saved. You're ${over} over at today's prices. Make a swap.`;

/** `Not saved. Too many new teams. Try again Thu 9:00am.`: the account's new-team limit (spec/09). */
export const tryAgainAt = (when: string) => `Not saved. Too many new teams. Try again ${when}.`;

/** Save team when the server can't be reached or fails: nothing stored, the squad kept. */
export const SAVE_FAILED = "Couldn't save. Try again. Your squad is kept in this browser.";
