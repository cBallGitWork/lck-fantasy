// The front door's words, named once. Every word a player reads on this screen lives here.

import { against, HEADS } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import { SQUAD_WORDS } from "../../rift";

export const WORDS = {
  title: SCREEN_NAME.createTeam,
  hangul: "스쿼드 선택",
  picked: "Picked",
  bank: HEADS.bank,
  teamCap: "Team cap",
  view: HEADS.view,
  listView: "List view",
  reset: "Reset",
  autoFill: "Auto-fill",
  save: SQUAD_WORDS.save,
  bench: HEADS.bench,
  /** An empty bench place's name; an empty Flex is named Flex, as Pick Team names the slot. */
  anyRole: "Any role",
  players: "Players",
  allRoles: "All roles",
  search: "Find a player",
  all: "All",
  noPlayers: "No players found",
  role: HEADS.role,
  player: HEADS.player,
  price: HEADS.price,
  pts: HEADS.pts,
  owned: HEADS.owned,
  next: HEADS.next,
  pick: "Pick",
  remove: "Remove",
  /** The news once a pick goes in: `Zeus added`. */
  added: "added",
  /** Why Save team is off once all nine are in: `0.3m over`, the league's money sign in front. */
  over: "over",
  /** No place he fits. */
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
  /** Once every deadline this season has passed, or before the season is loaded. */
  shut: "Sign-up is shut",
  shutLine: "It opens again before the next season.",
  noPassword: "No password is stored.",
  yourTeam: "Your team",
  teamName: "Team name",
  favouriteTeam: "Favourite team",
  chooseTeam: "Choose a team",
  country: "Country",
  chooseCountry: "Choose a country",
  /** Spec/09's sentence, its gameweek a week as the Glossary says a screen writes it:
   *  `Both lock when your first week starts: Wed 7:45am.` */
  lockAt: "Both lock when your first week starts:",
  tickStart: "I'm 16 or over and accept the",
  terms: SCREEN_NAME.terms,
  and: "and",
  privacy: SCREEN_NAME.privacy,
} as const;

export const SORT_WORDS = { points: "Points", price: "Price", owned: "Owned" } as const;
export type SortKey = keyof typeof SORT_WORDS;

/** `v KT`: a team's next opponent; nothing when it has none. */
export const nextAgainst = (opponent: string | undefined) => (opponent ? against([opponent]) : "");

/** `5 to pick`: why Save team is off. */
export const toPick = (left: number) => `${left} to pick`;

/** `Your squad of 9 is kept while you sign up.`: its size from the competition's data. */
export const keptLead = (size: number) => `Your squad of ${size} is kept while you sign up.`;

/** `Pick Chovy`, `Remove Zeus`: a key's name for a reader. */
export const keyFor = (key: string, name: string) => `${key} ${name}`;

/** `Sort: Points ▾`. */
export const sortLabel = (sort: string) => `Sort: ${sort} ▾`;

/** `Team: All ▾`. */
export const teamLabel = (team: string) => `Team: ${team} ▾`;

/** `Continue with Google`. */
export const continueWith = (provider: string) => `Continue with ${provider}`;

/** `1 of 2`: the sign-up step. */
export const stepOf = (step: number) => `${step} of 2`;

/** Save team until sign-in is live: nothing is stored, and the squad stays kept. */
export const SAVE_NOT_LIVE = "Not saved. Sign-up isn't open yet. Your squad is kept in this browser.";

/** Continue with Google or Discord until its keys are set: no sign-in, and the squad stays kept. */
export const SIGN_IN_NOT_OPEN = "Sign-in isn't open yet. Your squad is kept in this browser.";

/** Continue with Google or Discord when its sign-in fails: the squad stays kept. */
export const SIGN_IN_FAILED = "Couldn't sign in. Try again. Your squad is kept in this browser.";

/** `Baron Steal FC is in. 화이팅!`: the one cheer on Save team (spec/09). */
export const joinedCheer = (teamName: string) => `${teamName.trim()} is in. 화이팅!`;

/** Why the server refused Save team, by its rule (convex/signIn/store.ts). The squad stays kept, unless
 *  the account already has a team: then the page takes it to Pick Team (spec/09, Signing in again). */
export const SAVE_REFUSED = {
  signedOut: "Not saved. Sign in first. Your squad is kept in this browser.",
  seasonOver: "Not saved. The season's last deadline has passed.",
  hasTeam: "Not saved. This account already has a team.",
  noManager: "Not saved. Sign up first. Your squad is kept in this browser.",
  closed: "Not saved. Sign-up is by invite only for now.",
  noInvite: "That invite code doesn't work. Check it and try again.",
  inviteUsed: "That invite code has been used. Ask for a new one.",
  signUp: "Not saved. Check your squad and answers, then try again.",
} as const;

/** `Not saved. You're ₩0.3m over at today's prices. Make a swap.`: a deadline moved prices since the pick (spec/09). */
export const overAtToday = (over: string) => `Not saved. You're ${over} over at today's prices. Make a swap.`;

/** `Not saved. Too many new teams. Try again Thu 9:00am.`: the account's new-team limit (spec/09). */
export const tryAgainAt = (when: string) => `Not saved. Too many new teams. Try again ${when}.`;

/** Save team when the server can't be reached or fails: nothing stored, the squad kept. */
export const SAVE_FAILED = "Couldn't save. Try again. Your squad is kept in this browser.";
