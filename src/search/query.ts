import { normalizeName } from "./normalize";

export const maxQueryLength = 128;

export type SearchPrompt = "empty" | "too-long" | "needs-name" | "no-results";

export interface SearchQuery {
  kind: "search";
  name: string;
  companyNumber: string;
}

const legalWords = new Set(["private", "pvt", "limited", "ltd"]);

export function parseSearchQuery(input: string): SearchQuery | { kind: SearchPrompt } {
  if (input.length > maxQueryLength) return { kind: "too-long" };

  const trimmed = input.trim();
  if (!trimmed) return { kind: "empty" };

  const name = normalizeName(trimmed.replace(/^m\s*\/\s*s(?:[.\s]+|$)/i, ""));
  if (!name) return { kind: "no-results" };
  if (/^\p{N}$/u.test(name)) return { kind: "no-results" };
  if (name.split(" ").every((word) => legalWords.has(word))) return { kind: "needs-name" };

  return { kind: "search", name, companyNumber: trimmed.replace(/\s+/g, "").toUpperCase() };
}
