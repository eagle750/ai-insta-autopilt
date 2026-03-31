/**
 * Deterministic checks on Gemini image prompts — catches risky phrasing before pixels render.
 * Complements Claude `proofreadGeminiImagePrompt` (typos); this layer **identifies** patterns models mishandle.
 */
import { logger } from "../utils/logger";

export type PromptQcSeverity = "high" | "medium" | "low";

export interface PromptQcIssue {
  code: string;
  severity: PromptQcSeverity;
  detail: string;
}

/**
 * Heuristic scan — **not** exhaustive; tune patterns as new failure modes appear.
 */
export function analyzeImagePrompt(prompt: string): PromptQcIssue[] {
  const p = prompt;
  const issues: PromptQcIssue[] = [];

  /** Bad: rotated / sideways edge labels. OK: "vertical stack" of horizontal pills. */
  const verticalEdgeRisk =
    /\b(rotated|90°|90\s*deg|sideways)\b/i.test(p) &&
    /\b(rail|edge|tab|label|chip|pill)\b/i.test(p);
  const verticalRailBad =
    /\bvertical\s+(rail|edge\s+label|sidebar\s+tab|margin\s+text|rotated)\b/i.test(p);
  if (verticalEdgeRisk || verticalRailBad) {
    issues.push({
      code: "VERTICAL_EDGE_TEXT",
      severity: "high",
      detail:
        "Prompt may induce vertical/sideways edge labels — diffusion models often garble or mirror these.",
    });
  }

  /** Avoid matching our own "forbid empty …" instructions. */
  if (
    /\b(draw|add|use|show|create|include)\b[\s\S]{0,80}\b(empty|blank)\s+(slot|row|cell|grid)\b/i.test(
      p
    )
  ) {
    issues.push({
      code: "EMPTY_TEMPLATE_LANGUAGE",
      severity: "high",
      detail:
        'Language may invite empty slots/cells — models often draw hollow "template" grids.',
    });
  }

  if (/\b(10|12|15)\s*(row|slot|pill)s?\b/i.test(p)) {
    issues.push({
      code: "FIXED_SLOT_COUNT",
      severity: "medium",
      detail:
        "Fixed high slot/row counts often become pre-drawn empty pill strips — prefer only as many rows as content lines.",
    });
  }

  if (/\bwireframe|placeholder\s+cell|matrix\s+of\s+empty/i.test(p)) {
    issues.push({
      code: "WIREFRAME_LANGUAGE",
      severity: "medium",
      detail: "Wireframe / placeholder wording can produce empty box matrices.",
    });
  }

  const dupWord = p.match(/\b([A-Za-z]{2,})\s+\1\b/gi);
  if (dupWord && dupWord.length > 0) {
    issues.push({
      code: "DUPLICATE_CONSECUTIVE_WORD",
      severity: "medium",
      detail: `Possible duplicated word stutter: ${dupWord.slice(0, 5).join("; ")}`,
    });
  }

  if (/\bOUT\s+OUT\b|\bIN\s+IN\b/i.test(p)) {
    issues.push({
      code: "DUPLICATE_TITLE_FRAGMENT",
      severity: "medium",
      detail: 'Repeated phrase fragment (e.g. "OUT OUT") — fix to single word.',
    });
  }

  if (/\bgarage\s+in\b/i.test(p)) {
    issues.push({
      code: "GARAGE_IN_TYPO",
      severity: "low",
      detail: 'Likely typo: use "Garbage in" (GIGO), not "garage in".',
    });
  }

  return issues;
}

export function summarizeQcIssues(issues: PromptQcIssue[]): string {
  if (issues.length === 0) return "none";
  return issues.map((i) => `${i.code}(${i.severity})`).join(", ");
}

export function logPromptQc(context: string, issues: PromptQcIssue[]): void {
  if (issues.length === 0) {
    logger.info(`[image-prompt-qc] ${context}`, { issues: "none" });
    return;
  }
  const high = issues.filter((i) => i.severity === "high");
  if (high.length > 0) {
    logger.warn(`[image-prompt-qc] ${context}`, {
      count: issues.length,
      codes: issues.map((i) => i.code),
      details: issues.map((i) => `${i.code}: ${i.detail}`),
    });
  } else {
    logger.info(`[image-prompt-qc] ${context}`, {
      count: issues.length,
      codes: issues.map((i) => i.code),
    });
  }
}
