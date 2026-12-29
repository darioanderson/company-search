import { loadCompanies } from "../data/loadCompanies";
import { filterCompanies, type IndexedCompany } from "./filter";
import { getMatchInfo, type SearchResult } from "./matchInfo";
import { normalizeName, withoutLegalSuffix } from "./normalize";
import { parseSearchQuery, type SearchPrompt } from "./query";
import { rankMatches } from "./rank";

export type { Company } from "../data/loadCompanies";
export type { MatchReason, SearchResult } from "./matchInfo";

export interface SearchOutcome {
  status: SearchPrompt | "matches";
  results: SearchResult[];
}

const index: IndexedCompany[] = loadCompanies().map((company) => {
  const fields = ["name", "old_name"] as const;
  const names: IndexedCompany["names"] = [];
  for (const field of fields) {
    const name = company[field];
    if (!name) continue;
    const normalized = normalizeName(name);
    names.push({ field, normalized, main: withoutLegalSuffix(normalized) });
  }
  return { company, names };
});

export function searchCompanies(query: string): SearchResult[] {
  return runCompanySearch(query).results;
}

export function runCompanySearch(input: string): SearchOutcome {
  const query = parseSearchQuery(input);
  if (query.kind !== "search") return { status: query.kind, results: [] };

  const candidates = filterCompanies(index, query);
  const ranked = rankMatches(candidates.map(getMatchInfo), query.name);

  const bestByCompany = new Map<string, SearchResult>();
  for (const result of ranked) {
    const number = result.company.company_number;
    if (!bestByCompany.has(number)) bestByCompany.set(number, result);
  }

  const results = [...bestByCompany.values()];
  return { status: results.length ? "matches" : "no-results", results };
}
