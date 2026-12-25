import { createContext } from "react";

/** Whether the Rift a tile stands on is a phone's (narrower than `measure.riftPhone`): `Rift` sets it, `Tile` reads it. */
export const PhoneRift = createContext(false);
