import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { StoredStream } from "../../convex/world/streams";
import { REGION_SEASON } from "../../shared/region";

/** The region's streams as an admin keeps them (spec/12, Live), in their order; undefined until read. */
export const useStreamList = (): StoredStream[] | undefined => useQuery(api.world.streams.streamList, { competition: REGION_SEASON.competition });
