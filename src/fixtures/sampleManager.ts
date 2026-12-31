// The sample manager every picture shows, in a file of its own: the app names them on every page where there is no
// server, and must not load the rest of the made-up data to do it.

export const SAMPLE_MANAGER = {
  /** Their page's address, `/manager/sam-lee`, as a league row links it (`managerIdOf`). */
  id: "sam-lee",
  team: "Baron Steal FC",
  name: "Sam Lee",
  country: "United Kingdom",
} as const;
