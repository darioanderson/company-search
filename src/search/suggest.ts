import { normalizeName } from "./normalize";
import { maxQueryLength } from "./query";

const ignoredWords = new Set(["private", "pvt", "limited", "ltd", "india"]);
const suggestionLimit = 6;
const orderBonus = 0.001;
const firstWordFallbackScore = 0.35;

type ScoredName = { name: string; score: number; usesFallback?: boolean; firstWordPrefix?: boolean };

function isRelevantWord(word: string): boolean {
  return word.length > 0 && !ignoredWords.has(word);
}

function wordsOf(name: string): string[] {
  return normalizeName(name).split(" ").filter(isRelevantWord);
}

function similarity(typed: string, target: string): number {
  let previous = Array.from({ length: target.length + 1 }, (_, i) => i);
  for (let row = 1; row <= typed.length; row++) {
    const next = [row];
    for (let column = 1; column <= target.length; column++) {
      next[column] = Math.min(
        previous[column] + 1,
        next[column - 1] + 1,
        previous[column - 1] + Number(typed[row - 1] !== target[column - 1]),
      );
    }
    previous = next;
  }
  return 1 - previous[target.length] / Math.max(typed.length, target.length);
}

function appearsInOrder(typed: string, target: string): boolean {
  let position = 0;
  for (const letter of typed) {
    const found = target.indexOf(letter, position);
    if (found < 0) return false;
    position = found + letter.length;
  }
  return true;
}

function scoreWord(typed: string, target: string): number {
  if (typed === target) return 1;
  if (target.startsWith(typed)) return 0.95;
  if (typed.length < 3) return 0;

  const full = similarity(typed, target);
  let score = full >= 0.5 ? full * 0.9 : 0;
  if (typed[0] === target[0]) {
    if (typed.length >= 5 && target.length > typed.length) {
      const prefix = similarity(typed, target.slice(0, typed.length));
      if (prefix >= 0.7) score = Math.max(score, prefix * 0.85);
    }
    if (typed.length >= target.length * 0.4 && appearsInOrder(typed, target)) {
      score = Math.max(score, 0.7);
    }
  }
  return score;
}

function bestAssignment(scores: number[][]): number {
  const used = new Set<number>();
  let best = 0;

  // Try every usable pairing because the best word for one term might be needed by another.
  function visit(term: number, total: number, previous: number, ordered: boolean) {
    if (term === scores.length) {
      best = Math.max(best, total / scores.length + (ordered && term > 1 ? orderBonus : 0));
      return;
    }
    for (const [index, score] of scores[term].entries()) {
      if (score === 0 || used.has(index)) continue;
      used.add(index);
      visit(term + 1, total + score, index, ordered && index > previous);
      used.delete(index);
    }
  }

  visit(0, 0, -1, true);
  return best;
}

export function createCompanySuggester(companyNames: readonly string[]) {
  const names = [...new Set(companyNames)].map((name) => ({ name, words: wordsOf(name) }))
    .filter(({ words }) => words.length > 0);

  return (input: string): string[] => {
    if (input.length > maxQueryLength) return [];
    const typedWords = normalizeName(input).split(" ");
    const terms = typedWords.filter(isRelevantWord);
    if (!terms.length) return [];

    const prefix = typedWords.length === 1 ? terms[0] : "";
    const wordScores = terms.map(() => new Map<string, number>());
    const matches: ScoredName[] = [];
    const families: ScoredName[] = [];

    for (const { name, words } of names) {
      const prefixLength = Math.max(0, ...terms.map((term) => words[0].startsWith(term) ? term.length : 0));
      if (prefixLength) families.push({ name, score: prefixLength / words[0].length });
      if (terms.length > words.length) continue;

      let usesFallback = false;
      const scores = terms.map((term, index) => {
        const scoresForTerm = words.map((word) => {
          const cached = wordScores[index].get(word);
          if (cached !== undefined) return cached;
          const score = scoreWord(term, word);
          wordScores[index].set(word, score);
          return score;
        });
        const prefixLength = Math.min(term.length - 1, 3);
        if (term.length >= 2 && !scoresForTerm.some((score) => score > 0) &&
          words[0].startsWith(term.slice(0, prefixLength))) {
          scoresForTerm[0] = firstWordFallbackScore;
          usesFallback = true;
        }
        return scoresForTerm;
      });
      const score = bestAssignment(scores);
      if (score > 0) {
        const firstWordPrefix = Boolean(prefix) && words[0].startsWith(prefix);
        matches.push({ name, score, usesFallback, firstWordPrefix });
      }
    }

    return (matches.length ? matches : families)
      .sort((left, right) => Number(Boolean(left.usesFallback)) - Number(Boolean(right.usesFallback)) ||
        Number(Boolean(right.firstWordPrefix)) - Number(Boolean(left.firstWordPrefix)) ||
        right.score - left.score || left.name.localeCompare(right.name))
      .slice(0, suggestionLimit)
      .map(({ name }) => name);
  };
}
