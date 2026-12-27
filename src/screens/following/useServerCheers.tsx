import { useMutation, useQuery } from "convex/react";
import { useState, type ReactNode } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { REGION_SEASON } from "../../../shared/region";
import { CheerPicker } from "./CheerPicker";
import { receiverLine, type FollowingData } from "./rules";
import { OPENS_ON, type Picking } from "./useCheerPicker";

/** The cheer picker on the server: `open` it on a manager; its lines, those that fit their last final week, are read then. */
export function useServerCheers(): { open: (managerId: string) => void; sheetOn: (data: FollowingData) => ReactNode } {
  const [picking, setPicking] = useState<Picking | null>(null);
  const [sending, setSending] = useState(false);
  const entry = picking && (picking.managerId as Id<"entries">);
  const lines = useQuery(api.following.cheerStore.linesFor, entry ? { ...REGION_SEASON, entry } : "skip");
  const send = useMutation(api.following.cheerStore.send);
  const sheetOn = (data: FollowingData): ReactNode => {
    const receiver = picking && data.following.find((one) => one.id === picking.managerId);
    if (!picking || !receiver || !lines) return null;
    const picked = picking.lineId ?? lines.find((line) => line.kind === picking.kind)?.id;
    // The picker closes once it has gone, so a call refused leaves it open; the refusal reaches the page's error report.
    const onSend = async () => {
      if (sending || picked === undefined) return;
      setSending(true);
      try {
        await send({ ...REGION_SEASON, entry: receiver.id as Id<"entries">, kind: picking.kind, line: picked });
        setPicking(null);
      } finally {
        setSending(false);
      }
    };
    return (
      <CheerPicker
        receiver={receiver}
        line={receiverLine(data, receiver)}
        lines={lines}
        kind={picking.kind}
        picked={picked}
        onKind={(kind) => setPicking({ managerId: receiver.id, kind })}
        onPick={(lineId) => setPicking({ ...picking, lineId })}
        onSend={() => void onSend()}
        onClose={() => setPicking(null)}
      />
    );
  };
  return { open: (managerId) => setPicking({ managerId, kind: OPENS_ON }), sheetOn };
}
