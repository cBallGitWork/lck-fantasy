/** Fetches `url`, its whole answer read within `timeoutMs`. Throws when the answer isn't OK, naming
 *  who answered and the status: `Drive answered 403`. */
export async function fetchOk(url: string, who: string, timeoutMs: number, options: RequestInit = {}): Promise<Response> {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new Error(`${who} answered ${response.status}`);
  return response;
}
