// A league deleted under you gives way to your leagues, and says so (spec/08).
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PATHS } from "../../paths";
import { WORDS } from "./words";

/**
 * The screen's one line in a toast, and its setter. A league deleted, even as you view it, says so and
 * gives way to your leagues (spec/08; Craig, 8 Dec 2026). `/leagues` and `/leagues/$leagueId` share one
 * mounted screen, so the line set here is still there after the move.
 */
export function useNote(deleted: boolean): [note: string | undefined, setNote: (note: string | undefined) => void] {
  const navigate = useNavigate();
  const [note, setNote] = useState<string>();
  if (deleted && note !== WORDS.leagueDeleted) setNote(WORDS.leagueDeleted);
  useEffect(() => {
    if (deleted) void navigate({ to: PATHS.leagues, replace: true });
  }, [deleted, navigate]);
  return [note, setNote];
}
