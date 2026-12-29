import { describe, expect, it } from "vitest";
import { loadCompanies } from "../src/data/loadCompanies";
import { searchCompanies, type SearchResult } from "../src/search";
import { filterResults, getFilterValues } from "../src/search/filters";
import { sortResults } from "../src/search/rank";

const results = searchCompanies("Manthan Logistics");

function numbers(matches: readonly SearchResult[]): string[] {
  return matches.map(({ company }) => company.company_number);
}

describe("result sorting", () => {
  it("defaults to the original match order", () => {
    expect(sortResults(results)).toEqual(results);
    expect(sortResults(results, "best-match")[0].company.company_number).toBe("U10578RJ2006PTC147813");
  });

  it("sorts all matches by newest incorporation date first", () => {
    expect(numbers(sortResults(results, "newest"))).toEqual([
      "U10105KL2018PLC137675",
      "U36240MH2012PTC125756",
      "U42931RJ2008PTC175761",
      "U10578RJ2006PTC147813",
      "U98736TG2000PTC157129",
      "U16488TG1997PTC100685",
      "U41667KA1994PTC104110",
    ]);
  });

  it("sorts by the numeric paid-up capital without modifying the search ranking", () => {
    const bestMatchOrder = numbers(results);
    expect(numbers(sortResults(results, "capital"))).toEqual([
      "U16488TG1997PTC100685",
      "U98736TG2000PTC157129",
      "U10105KL2018PLC137675",
      "U10578RJ2006PTC147813",
      "U36240MH2012PTC125756",
      "U42931RJ2008PTC175761",
      "U41667KA1994PTC104110",
    ]);
    expect(numbers(results)).toEqual(bestMatchOrder);
  });

  it("sorts only companies that pass both filters", () => {
    const { matches } = filterResults(
      results,
      { state: "Telangana", status: "Active" },
      getFilterValues(loadCompanies()),
    );

    expect(numbers(sortResults(matches, "capital"))).toEqual([
      "U16488TG1997PTC100685",
      "U98736TG2000PTC157129",
    ]);
    expect(numbers(sortResults(matches, "newest"))).toEqual([
      "U98736TG2000PTC157129",
      "U16488TG1997PTC100685",
    ]);
  });

  it.each(["newest", "capital"] as const)("keeps the match order for ties in %s", (order) => {
    const tied = results.slice(0, 2).map((result) => ({
      ...result,
      company: { ...result.company, incorporated: "2000-01-01", paid_up_capital_inr: 100_000 },
    }));

    expect(sortResults(tied, order)).toEqual(tied);
  });
});
