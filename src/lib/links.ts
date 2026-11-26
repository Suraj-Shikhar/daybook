/** Pulls the first http(s) link out of shared text like "Check this out https://…". */
export function extractUrl(text: string): string | null {
  return text.match(/https?:\/\/\S+/)?.[0] ?? null
}
