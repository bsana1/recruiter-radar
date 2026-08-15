/**
 * Some model responses wrap JSON in a ```json ... ``` code fence despite
 * being told to return raw JSON only. Strips it before parsing rather than
 * failing on otherwise-valid JSON.
 */
export function stripJsonFence(text: string): string {
  return text
    .trim()
    .replace(/^```(?:json)?\n?/, "")
    .replace(/\n?```$/, "");
}
