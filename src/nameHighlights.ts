import { normalizeName } from "./search/normalize";

type Range = [start: number, end: number];

export function nameHighlights(name: string, input: string, fuzzy = false): Range[] {
  const normalizedQuery = normalizeName(input);
  const queryWords = /^\p{L}$/u.test(normalizedQuery)
    ? [normalizedQuery]
    : normalizedQuery.split(" ").filter((word) => word.length >= 2);
  if (!queryWords.length) return [];

  // Keep source offsets so highlights preserve spelling, punctuation and accents.
  const letters = Array.from(name.matchAll(/[\p{L}\p{N}]\p{M}*/gu)).flatMap(({ 0: text, index: start }) =>
    normalizeName(text).split("").map((letter) => ({ letter, start, end: start + text.length })),
  );
  const compactName = letters.map(({ letter }) => letter).join("");
  const compactQuery = queryWords.join("");
  const position = compactName.indexOf(compactQuery);
  if (position >= 0) {
    return [[letters[position].start, letters[position + compactQuery.length - 1].end]];
  }

  const ranges: Range[] = [];
  for (const token of name.matchAll(/[\p{L}\p{N}\p{M}]+/gu)) {
    const [text] = token;
    const word = /^pvt$/i.test(text) ? "private" : normalizeName(text);
    if (queryWords.includes(word)) {
      ranges.push([token.index, token.index + text.length]);
      continue;
    }
    const literal = queryWords.find((query) => word.includes(query));
    if (literal && word.length === text.length) {
      const start = token.index + word.indexOf(literal);
      ranges.push([start, start + literal.length]);
      continue;
    }
    if (!fuzzy || word.length !== text.length) continue;
    let prefix = 0;
    for (const query of queryWords) {
      let shared = 0;
      while (shared < word.length && word[shared] === query[shared]) shared++;
      if (shared >= Math.max(3, Math.ceil(query.length / 2))) prefix = Math.max(prefix, shared);
    }
    if (prefix) ranges.push([token.index, token.index + prefix]);
  }
  return ranges;
}
