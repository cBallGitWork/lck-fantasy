/** What a record holds under a key an address or a manager gave; undefined for a word every object holds (`constructor`), which a plain look-up finds. */
export const ownOf = <T>(record: Readonly<Record<string, T>>, key: string): T | undefined => (Object.hasOwn(record, key) ? record[key] : undefined);
