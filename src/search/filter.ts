import type { Company } from "../data/loadCompanies";
import { withoutLegalSuffix } from "./normalize";
import type { SearchQuery } from "./query";

type NameField = "name" | "old_name";

export interface IndexedCompany {
  company: Company;
  names: { field: NameField; normalized: string; main: string }[];
}

export type CandidateMatch =
  | { company: Company; field: "company_number"; kind: "exact" | "partial" | "fuzzy"; distance: number }
  | { company: Company; field: NameField; kind: "exact" | "partial" | "words" | "suffix" | "suffix-typo" | "spacing" | "fuzzy"; distance: number };

function isOneEditApart(left: string, right: string): boolean {
  if (Math.abs(left.length - right.length) > 1) return false;
  if (left.length > right.length) return isOneEditApart(right, left);

  let firstDifference = 0;
  while (firstDifference < left.length && left[firstDifference] === right[firstDifference]) {
    firstDifference++;
  }

  const next = firstDifference + 1;
  if (left.length < right.length) return left.slice(firstDifference) === right.slice(next);
  if (firstDifference === left.length) return false;

  return left.slice(next) === right.slice(next) || (
    left[firstDifference] === right[next] &&
    left[next] === right[firstDifference] &&
    left.slice(next + 1) === right.slice(next + 1)
  );
}

function repairLegalEnding(query: string): string {
  const words = query.split(" ");
  const last = words.at(-1)!;
  const previous = words.at(-2);
  if (previous && (last === "limited" || last === "ltd") &&
    (isOneEditApart(previous, "private") || isOneEditApart(previous, "pvt"))) {
    return [...words.slice(0, -2), "private limited"].join(" ");
  }
  if (withoutLegalSuffix(query) !== query) return query;

  if ((previous === "private" || previous === "pvt") &&
    (isOneEditApart(last, "limited") || isOneEditApart(last, "ltd"))) {
    return [...words.slice(0, -2), "private limited"].join(" ");
  }
  if (isOneEditApart(last, "limited") || (words.length >= 3 && isOneEditApart(last, "ltd"))) {
    return [...words.slice(0, -1), "limited"].join(" ");
  }
  return query;
}

function editDistance(query: string, name: string): number {
  // Each cell holds the cost of matching the prefixes up to that row and column.
  const left = [...query];
  const right = [...name];
  const costs = Array.from({ length: left.length + 1 }, (_, row) =>
    Array.from({ length: right.length + 1 }, (_, column) =>
      row === 0 ? column : row,
    ),
  );

  for (let row = 1; row <= left.length; row++) {
    for (let column = 1; column <= right.length; column++) {
      const substitution = left[row - 1] === right[column - 1] ? 0 : 1;
      costs[row][column] = Math.min(
        costs[row - 1][column] + 1,
        costs[row][column - 1] + 1,
        costs[row - 1][column - 1] + substitution,
      );

      if (
        row > 1 && column > 1 &&
        left[row - 1] === right[column - 2] &&
        left[row - 2] === right[column - 1]
      ) {
        costs[row][column] = Math.min(costs[row][column], costs[row - 2][column - 2] + 1);
      }
    }
  }

  return costs[left.length][right.length];
}

function spacingDistance(query: string, compactQuery: string, words: string[]): number {
  for (let start = 0; start < words.length; start++) {
    let compactPhrase = "";
    for (let end = start; end < words.length; end++) {
      compactPhrase += words[end];
      if (!compactQuery.startsWith(compactPhrase)) break;
      if (compactPhrase === compactQuery) {
        return editDistance(query, words.slice(start, end + 1).join(" "));
      }
    }
  }

  return Infinity;
}

function closestPhrase(
  query: string,
  queryWords: string[],
  words: string[],
  limit: number,
  allowAnchoredEdit: boolean,
): number {
  const queryLength = [...query].length;
  let best = Infinity;

  for (let start = 0; start <= words.length - queryWords.length; start++) {
    const phrase = words.slice(start, start + queryWords.length);
    const anchored = allowAnchoredEdit && queryWords.some((word, index) =>
      word.length >= 3 && word === phrase[index],
    );
    const phraseLimit = anchored ? 2 : limit;
    const text = phrase.join(" ");
    if (Math.abs([...text].length - queryLength) > phraseLimit) continue;

    const distance = editDistance(query, text);
    if (distance <= phraseLimit) best = Math.min(best, distance);
  }

  return best;
}

function wordMatchDistance(queryWords: string[], name: string, allowOneEdit = false): number {
  const available = name.split(" ");
  const missing: string[] = [];
  for (const word of queryWords) {
    const index = available.indexOf(word);
    if (index === -1) missing.push(word);
    else available.splice(index, 1);
  }
  if (!missing.length) return 0;
  if (allowOneEdit && queryWords.length > 1 && missing.length === 1 && missing[0].length >= 4 &&
    available.some((word) => Math.abs(word.length - missing[0].length) <= 1 && editDistance(missing[0], word) === 1)) {
    return 1;
  }
  return Infinity;
}

export function filterCompanies(
  index: readonly IndexedCompany[],
  { companyNumber, name: query }: SearchQuery,
): CandidateMatch[] {
  const numberMatch = index.find(({ company }) => company.company_number === companyNumber);
  if (numberMatch) {
    return [{ company: numberMatch.company, field: "company_number", kind: "exact", distance: 0 }];
  }

  const numberSuggestions: CandidateMatch[] = [];
  for (const { company } of index) {
    if (isOneEditApart(companyNumber, company.company_number)) {
      numberSuggestions.push({ company, field: "company_number", kind: "fuzzy", distance: 1 });
    }
  }
  if (numberSuggestions.length > 0) return numberSuggestions;

  if (/^[A-Z0-9]+$/.test(companyNumber) && /\d/.test(companyNumber)) {
    const numberParts: CandidateMatch[] = [];
    for (const { company } of index) {
      if (company.company_number.includes(companyNumber)) {
        numberParts.push({ company, field: "company_number", kind: "partial", distance: 0 });
      }
    }
    if (numberParts.length > 0) return numberParts;
  }

  if (/^\p{L}(?: ?\p{L})?$/u.test(query)) {
    return index.flatMap(({ company, names }): CandidateMatch[] =>
      names.some(({ field, normalized }) => field === "name" && normalized.startsWith(query))
        ? [{ company, field: "name", kind: "partial", distance: 0 }]
        : [],
    );
  }

  const correctedQuery = repairLegalEnding(query);
  const suffixTypo = correctedQuery !== query;
  const queryMain = withoutLegalSuffix(correctedQuery);
  if (!queryMain) return [];
  const querySuffix = correctedQuery.slice(queryMain.length);
  const mainWords = queryMain.split(" ");
  const companyEnding = mainWords.length > 1 && mainWords.at(-1) === "company";
  const queryWords = query.split(" ");
  const compactQuery = queryWords.join("");
  const letterCount = query.match(/\p{L}/gu)?.length ?? 0;
  const limit = letterCount >= 12 ? 2 : letterCount >= 4 ? 1 : 0;
  const allowAnchoredEdit = limit === 1 && letterCount >= 10 && queryWords.length > 1;
  const candidates: CandidateMatch[] = [];

  for (const { company, names } of index) {
    for (const { field, normalized, main } of names) {
      const differentSuffix = normalized.slice(main.length) !== querySuffix;
      if (querySuffix && (suffixTypo || differentSuffix)) {
        const mainDistance = wordMatchDistance(mainWords, main, true);
        if (Number.isFinite(mainDistance)) {
          const kind = suffixTypo ? "suffix-typo" : "suffix";
          const distance = mainDistance + Number(suffixTypo);
          candidates.push({ company, field, kind, distance });
        }
        continue;
      }

      const name = querySuffix ? normalized : main;
      if (name === query) {
        candidates.push({ company, field, kind: "exact", distance: 0 });
      } else if (name.includes(query)) {
        candidates.push({ company, field, kind: "partial", distance: 0 });
      } else if (mainWords.length > 1 && wordMatchDistance(mainWords, main) === 0) {
        candidates.push({ company, field, kind: "words", distance: 0 });
      } else if (companyEnding && wordMatchDistance(mainWords.slice(0, -1), main) === 0) {
        candidates.push({ company, field, kind: "suffix", distance: 0 });
      } else if (limit > 0) {
        const words = name.split(" ");
        const spacing = spacingDistance(query, compactQuery, words);
        if (Number.isFinite(spacing)) {
          candidates.push({ company, field, kind: "spacing", distance: spacing });
          continue;
        }

        const distance = Math.min(
          closestPhrase(query, queryWords, words, limit, allowAnchoredEdit),
          mainWords.length > 1 ? wordMatchDistance(mainWords, main, true) : Infinity,
        );
        if (Number.isFinite(distance)) {
          candidates.push({ company, field, kind: "fuzzy", distance });
        }
      }
    }
  }

  return candidates;
}
