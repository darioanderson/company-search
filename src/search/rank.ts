import type { MatchReason, SearchResult } from "./matchInfo";
import { normalizeName } from "./normalize";

export type SortOrder = "best-match" | "newest" | "capital";
type CompanyEntry = Pick<SearchResult, "company">;

const priority: Record<MatchReason, number> = {
  "company number": 0,
  "close company number": 0,
  "partial company number": 0,
  "exact current name": 1,
  "old name": 2,
  "partial name": 3,
  "spacing difference": 4,
  "matching name words": 5,
  "suffix difference": 6,
  "suffix spelling": 6,
  "close spelling": 7,
};

function compareMatchPriority(left: SearchResult, right: SearchResult): number {
  const leftPriority = priority[left.reason];
  const rightPriority = priority[right.reason];
  if (leftPriority < priority["partial name"] || rightPriority < priority["partial name"]) {
    return leftPriority - rightPriority;
  }
  return Number(left.matchedField === "old_name") - Number(right.matchedField === "old_name") ||
    leftPriority - rightPriority;
}

function compareNewest(left: CompanyEntry, right: CompanyEntry): number {
  return right.company.incorporated.localeCompare(left.company.incorporated);
}

function compareCapital(left: CompanyEntry, right: CompanyEntry): number {
  return right.company.paid_up_capital_inr - left.company.paid_up_capital_inr;
}

export function rankMatches(matches: readonly SearchResult[], query: string): SearchResult[] {
  const startsWithQuery = new Set(matches.filter(({ reason, matchedField, matchedValue }) =>
    reason === "partial name" && matchedField === "name" && normalizeName(matchedValue).startsWith(query),
  ));
  const tier = (match: SearchResult) => {
    const base = priority[match.reason];
    if (base <= priority["exact current name"]) return base;
    return startsWithQuery.has(match) ? 2 : 3;
  };
  return [...matches].sort((left, right) =>
    tier(left) - tier(right) ||
    compareMatchPriority(left, right) ||
    left.editDistance - right.editDistance ||
    Number(right.company.status === "Active") - Number(left.company.status === "Active") ||
    compareNewest(left, right) ||
    left.company.company_number.localeCompare(right.company.company_number),
  );
}

export function groupBestMatchResults<T extends CompanyEntry>(matches: readonly T[]): T[] {
  const byName = new Map<string, T[]>();
  // The first (highest-ranked) result determines where each registered name appears.
  for (const match of matches) {
    const { name } = match.company;
    const group = byName.get(name);
    if (group) group.push(match);
    else byName.set(name, [match]);
  }
  return [...byName.values()].flat();
}

export function sortResults<T extends CompanyEntry>(
  matches: readonly T[],
  order: SortOrder = "best-match",
): T[] {
  if (order === "best-match") return [...matches];

  // A stable sort keeps the existing search rank when dates or capital are tied.
  const compare = order === "newest" ? compareNewest : compareCapital;
  return [...matches].sort(compare);
}
