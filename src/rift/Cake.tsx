import { CAKE } from "./words";

/** A cake after his name, everywhere, in the week of his birthday (`birthdayIn`): looks only, no points (spec/13, Birthday week). */
export function Cake({ on }: { on: boolean | undefined }) {
  return on ? <> {CAKE}</> : null;
}
