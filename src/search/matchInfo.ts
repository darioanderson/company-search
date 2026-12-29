import type { Company } from "../data/loadCompanies";
import type { CandidateMatch } from "./filter";

export type MatchReason =
  | "company number"
  | "close company number"
  | "partial company number"
  | "exact current name"
  | "old name"
  | "partial name"
  | "matching name words"
  | "suffix difference"
  | "suffix spelling"
  | "spacing difference"
  | "close spelling";

export interface SearchResult {
  company: Company;
  reason: MatchReason;
  matchedField: CandidateMatch["field"];
  matchedValue: string;
  editDistance: number;
}

export function getMatchInfo({ company, field, kind, distance }: CandidateMatch): SearchResult {
  let reason: MatchReason;
  if (field === "company_number") {
    reason = kind === "exact" ? "company number"
      : kind === "partial" ? "partial company number"
        : "close company number";
  } else if (kind === "fuzzy") {
    reason = "close spelling";
  } else if (kind === "spacing") {
    reason = "spacing difference";
  } else if (kind === "partial") {
    reason = "partial name";
  } else if (kind === "words") {
    reason = "matching name words";
  } else if (kind === "suffix") {
    reason = "suffix difference";
  } else if (kind === "suffix-typo") {
    reason = "suffix spelling";
  } else {
    reason = field === "name" ? "exact current name" : "old name";
  }

  return {
    company,
    reason,
    matchedField: field,
    matchedValue: company[field] ?? "",
    editDistance: distance,
  };
}
