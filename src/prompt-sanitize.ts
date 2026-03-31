/**
 * Image models sometimes paint art-direction hex codes (#RRGGBB) as visible labels
 * (e.g. truncated "#6BB70"). Strip them from prompts; keep color intent in plain words elsewhere.
 */
export function stripHexColorCodesFromPrompt(s: string): string {
  return s
    .replace(/#[0-9A-Fa-f]{3,8}\b/gi, "")
    .replace(/\(\s*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** Instagram shows Markdown literally — strip common markers from captions and first comments. */
export function stripMarkdownForInstagram(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*\*/g, "")
    .replace(/__/g, "")
    .trim();
}
