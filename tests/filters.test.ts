import { describe, expect, it } from "vitest";
import { loadCompanies } from "../src/data/loadCompanies";
import { searchCompanies } from "../src/search";
import { describeFilteredEmpty, filterResults, getFilterValues } from "../src/search/filters";

const values = getFilterValues(loadCompanies());
const results = searchCompanies("Manthan Logistics");

describe("search result filters", () => {
  it("counts each state and status among the ranked search results", () => {
    const filtered = filterResults(results, { state: "", status: "" }, values);

    expect(filtered.matches).toEqual(results);
    expect(filtered.stateOptions).toEqual(expect.arrayContaining([
      { value: "", count: 7 },
      { value: "Kerala", count: 1 },
      { value: "Rajasthan", count: 2 },
      { value: "Telangana", count: 2 },
      { value: "Uttar Pradesh", count: 0 },
    ]));
    expect(filtered.statusOptions).toEqual([
      { value: "", count: 7 },
      { value: "Active", count: 4 },
      { value: "Amalgamated", count: 3 },
      { value: "Strike Off", count: 0 },
      { value: "Under Liquidation", count: 0 },
    ]);
  });

  it("combines filters and counts options against the other selected filter", () => {
    const filtered = filterResults(results, { state: "Rajasthan", status: "Active" }, values);

    expect(filtered.matches.map(({ company }) => company.company_number)).toEqual([
      "U10578RJ2006PTC147813",
    ]);
    expect(filtered.stateOptions).toEqual(expect.arrayContaining([
      { value: "", count: 4 },
      { value: "Rajasthan", count: 1 },
      { value: "Kerala", count: 0 },
      { value: "Telangana", count: 2 },
    ]));
    expect(filtered.statusOptions).toEqual(expect.arrayContaining([
      { value: "", count: 2 },
      { value: "Active", count: 1 },
      { value: "Amalgamated", count: 1 },
    ]));
  });

  it("explains when the selected state and status hide all matches", () => {
    const selection = { state: "Kerala", status: "Active" };
    const filtered = filterResults(results, selection, values);
    expect(filtered.matches).toEqual([]);
    expect(filtered.statusOptions).toContainEqual({ value: "Amalgamated", count: 1 });
    expect(describeFilteredEmpty(selection, results.length)).toBe(
      "No matches in Kerala with status Active, but 7 matches without filters.",
    );
  });

  it("reports matches in other states when only a state is selected", () => {
    const selection = { state: "Uttar Pradesh", status: "" };
    expect(filterResults(results, selection, values).matches).toEqual([]);
    expect(describeFilteredEmpty(selection, results.length)).toBe(
      "No matches in Uttar Pradesh, but 7 in other states.",
    );
  });

  it("clearing both filters restores every match in its original rank order", () => {
    const filtered = filterResults(results, { state: "Telangana", status: "Active" }, values);
    expect(filtered.matches.map(({ company }) => company.company_number)).toEqual([
      "U98736TG2000PTC157129",
      "U16488TG1997PTC100685",
    ]);
    expect(filterResults(results, { state: "", status: "" }, values).matches).toEqual(results);
  });
});
