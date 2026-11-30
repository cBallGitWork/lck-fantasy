/** Files loaded by `import.meta.glob`, keyed by their name without the folder or `.svg`: `data/lck/crests/T1.svg` is `T1`. */
export const byFileName = (files: Record<string, string>): Record<string, string> =>
  Object.fromEntries(Object.entries(files).map(([path, url]) => [path.match(/([^/]+)\.svg$/)?.[1] ?? path, url]));
