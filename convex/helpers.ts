// Helpers every part of the server shares; it holds no Convex function.
import { v } from "convex/values";

/** A validator for one of `values`: a role, a state, a kind. */
export const literals = <T extends string>(values: readonly [T, T, ...T[]]) =>
  v.union(...values.map((value) => v.literal(value)));

/** What went wrong, as text for a stored row and the admin's alert. */
export const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));
