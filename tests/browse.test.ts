import { describe, expect, it } from "vitest";
import { loadCompanies } from "../src/data/loadCompanies";
import { getResultPage } from "../src/resultPage";
import { searchCompanies } from "../src/search";
import { filterResults, getFilterValues } from "../src/search/filters";
import { sortResults } from "../src/search/rank";

const companies = loadCompanies();
const entries = companies.map((company) => ({ company }));
const values = getFilterValues(companies);

describe("directory browsing", () => {
  it("counts every company once in each browse facet", () => {
    const { stateOptions, statusOptions } = filterResults(entries, { state: "", status: "" }, values);
    for (const options of [stateOptions, statusOptions]) {
      expect(options[0]).toEqual({ value: "", count: 600 });
      expect(options.slice(1).reduce((sum, option) => sum + option.count, 0)).toBe(600);
    }
    expect(statusOptions).toContainEqual({ value: "Active", count: 339 });
  });

  it("lets a state browse selection narrow further by status", () => {
    const { matches, statusOptions } = filterResults(entries, { state: "Kerala", status: "Active" }, values);
    expect(matches.length).toBeGreaterThan(0);
    expect(matches.every(({ company }) => company.state === "Kerala" && company.status === "Active")).toBe(true);
    expect(statusOptions).toContainEqual({ value: "Active", count: matches.length });
  });

  it("shows more in batches after sorting, with the filtered total intact", () => {
    const { matches } = filterResults(entries, { state: "", status: "Active" }, values);
    const sorted = sortResults(matches, "capital");
    expect(getResultPage(sorted, 1)).toEqual({ visible: sorted.slice(0, 20), total: 339, hasMore: true });
    expect(getResultPage(sorted, 2)).toEqual({ visible: sorted.slice(0, 40), total: 339, hasMore: true });
    expect(getResultPage(sorted, 17)).toEqual({ visible: sorted, total: 339, hasMore: false });
  });

  it("pages search matches while keeping a short result list complete", () => {
    const long = searchCompanies("agro");
    expect(long.length).toBeGreaterThan(20);
    expect(getResultPage(long, 1)).toEqual({ visible: long.slice(0, 20), total: long.length, hasMore: true });
    const short = searchCompanies("Manthan Logistics");
    expect(getResultPage(short, 1)).toEqual({ visible: short, total: 7, hasMore: false });
  });
});
