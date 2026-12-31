// A save made as the sign-in runs out (spec/12, Pick Team and Transfers; Craig, 9 Dec 2026): refused as signed
// out, it is kept in this tab and Log in opens. Back from the sign-in, signed in, the page sends it again, once,
// and says how it went; the server refuses it if the deadline has passed meanwhile.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { REGION_KEY, type RegionKey } from "../../shared/region";
import { savedOrRefused, tabStorage, useSignIn, useToast, type SaveOutcome, type TabStorage } from "../parts";
import { continueSignIn, LogInSheet, type OnContinue } from "../screens/pick-team-signed-out/SignUp";
import type { Refusal } from "./week";

/** The pages whose saves wait out a log-in. */
export type SavingPage = "pickTeam" | "transfers";

/** A page's saves, by kind: Pick Team's Save, or Transfers' Confirm, Undo and Play. */
export interface Saves<Kind extends string> {
  /** Sends a save of `kind` with its arguments. */
  run: (kind: Kind, args: unknown) => Promise<unknown>;
  /** Why the server refused it. */
  lineOf: (refusal: Refusal, kind: Kind) => string;
  /** Said when it failed some other way. */
  failed: (kind: Kind) => string;
  /** Said once a kept save has gone through. */
  done: (kind: Kind) => string;
}

/** A save waiting for the log-in. */
export interface KeptSave<Kind extends string> {
  kind: Kind;
  args: unknown;
}

/** Where a save waits: its region's page. The tab keeps it across regions, so the LEC's page never sends the LCK's (#1179). */
export interface SaveHome {
  region: RegionKey;
  page: SavingPage;
}

const keyOf = ({ region, page }: SaveHome) => `flol.keptSave.${region}.${page}`;

/** `page` in the region this page load shows. */
const homeOf = (page: SavingPage): SaveHome => ({ region: REGION_KEY, page });

/** The pages that have looked for their kept save since this page load: only the first look may send it. */
const lookedThisLoad = new Set<SavingPage>();

/** Keeps `kept` in this tab, for the page to send once it is signed in again. */
export const keepSave = <Kind extends string>(storage: TabStorage | undefined, home: SaveHome, kept: KeptSave<Kind>) => storage?.setItem(keyOf(home), JSON.stringify(kept));

/** Drops the page's kept save, as Log in is closed. */
export const dropSave = (storage: TabStorage | undefined, home: SaveHome) => storage?.removeItem(keyOf(home));

/**
 * Drops `home`'s kept save and, `backFromLogIn` (the first look since the tab came back signed in from Log in),
 * sends it: the line saying how it went, or null with none sent. Anywhere else, as a page left in-app with Log in
 * still open is opened again, it is dropped unsent, so an old save never lands over a team changed since.
 */
export async function finishKeptSave<Kind extends string>(storage: TabStorage | undefined, home: SaveHome, saves: Saves<Kind>, backFromLogIn: boolean): Promise<string | null> {
  const raw = storage?.getItem(keyOf(home)) ?? null;
  if (raw === null) return null;
  dropSave(storage, home);
  if (!backFromLogIn) return null;
  let kept: KeptSave<Kind>;
  try {
    kept = JSON.parse(raw) as KeptSave<Kind>;
  } catch (error) {
    console.error("A kept save couldn't be read:", error);
    return null;
  }
  const { kind, args } = kept;
  const outcome = await savedOrRefused<Refusal>(() => saves.run(kind, args), (refusal) => saves.lineOf(refusal, kind), saves.failed(kind));
  return "saved" in outcome ? saves.done(kind) : outcome.refused;
}

/** Sends `sent`; refused because the sign-in has run out, it is kept in `storage` for after Log in and `onKept` runs. */
export const sendOrKeep = <Kind extends string>(storage: TabStorage | undefined, home: SaveHome, saves: Saves<Kind>, sent: KeptSave<Kind>, onKept: () => void) =>
  savedOrRefused<Refusal>(
    () => saves.run(sent.kind, sent.args),
    (refusal) => {
      if (refusal.rule === "signedOut") {
        keepSave(storage, home, sent);
        onKept();
      }
      return saves.lineOf(refusal, sent.kind);
    },
    saves.failed(sent.kind),
  );

/**
 * `page`'s saves in this page's region, each kept and Log in opened when the sign-in has run out; and, once signed in again, the kept
 * one sent. `save` answers as `savedOrRefused` does. `kept` is true while a save waits for the log-in, so the page
 * lets the browser leave for the provider without asking. `logIn` is Log in and what the kept save's
 * answer says, drawn beside the page.
 */
export function useLogInToSave<Kind extends string>(page: SavingPage, saves: Saves<Kind>): { save: (kind: Kind, args: unknown) => Promise<SaveOutcome>; kept: boolean; logIn: ReactNode } {
  const signIn = useSignIn();
  const [kept, setKept] = useState(false);
  const { toast, say } = useToast();
  /** Set once the kept save has been looked for, so it is sent once, however often the page draws. */
  const looked = useRef(false);
  useEffect(() => {
    if (!signIn.signedIn || looked.current) return;
    looked.current = true;
    // Every Log in leaves for the provider, so the page that sends a kept save is a fresh load, back signed in.
    const backFromLogIn = Boolean(signIn.backFromSignIn) && !lookedThisLoad.has(page);
    lookedThisLoad.add(page);
    void finishKeptSave(tabStorage(), homeOf(page), saves, backFromLogIn).then((line) => line && say(line));
  }, [signIn.signedIn, signIn.backFromSignIn, page, saves, say]);

  const save = (kind: Kind, args: unknown) => sendOrKeep(tabStorage(), homeOf(page), saves, { kind, args }, () => setKept(true));
  const close = () => {
    dropSave(tabStorage(), homeOf(page));
    setKept(false);
  };
  const signInWith: OnContinue = async (provider, closed) => {
    const line = await continueSignIn(provider, signIn, closed);
    if (line) say(line);
    return line;
  };
  const logIn = (
    <>
      {kept && <LogInSheet onContinue={signInWith} onClose={close} />}
      {toast}
    </>
  );
  return { save, kept, logIn };
}
