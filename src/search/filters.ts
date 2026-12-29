import type { Company } from "../data/loadCompanies";

export interface FilterSelection {
  state: string;
  status: string;
}

export interface FilterOption {
  value: string;
  count: number;
}

interface FilterValues {
  state: string[];
  status: string[];
}

export function getFilterValues(companies: readonly Company[]): FilterValues {
  return {
    state: [...new Set(companies.map(({ state }) => state))].sort(),
    status: [...new Set(companies.map(({ status }) => status))].sort(),
  };
}

function countOptions(values: readonly string[], counts: Map<string, number>): FilterOption[] {
  const total = [...counts.values()].reduce((sum, count) => sum + count, 0);
  return [{ value: "", count: total }, ...values.map((value) => ({
    value,
    count: counts.get(value) ?? 0,
  }))];
}

export function filterResults<T extends { company: Company }>(
  results: readonly T[],
  selection: FilterSelection,
  values: FilterValues,
) {
  const matches: T[] = [];
  const stateCounts = new Map<string, number>();
  const statusCounts = new Map<string, number>();

  for (const result of results) {
    const { state, status } = result.company;
    const matchesState = !selection.state || state === selection.state;
    const matchesStatus = !selection.status || status === selection.status;

    if (matchesStatus) stateCounts.set(state, (stateCounts.get(state) ?? 0) + 1);
    if (matchesState) statusCounts.set(status, (statusCounts.get(status) ?? 0) + 1);
    if (matchesState && matchesStatus) matches.push(result);
  }

  return {
    matches,
    stateOptions: countOptions(values.state, stateCounts),
    statusOptions: countOptions(values.status, statusCounts),
  };
}

export function describeFilteredEmpty({ state, status }: FilterSelection, total: number): string {
  if (state && status) {
    const matches = total === 1 ? "match" : "matches";
    return `No matches in ${state} with status ${status}, but ${total} ${matches} without filters.`;
  }
  if (state) {
    return `No matches in ${state}, but ${total} in other states.`;
  }
  return `No matches with status ${status}, but ${total} with other statuses.`;
}
