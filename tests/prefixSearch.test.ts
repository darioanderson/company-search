import { describe, expect, it } from "vitest";
import { loadCompanies } from "../src/data/loadCompanies";
import { runCompanySearch, searchCompanies } from "../src/search";

describe("search as users type", () => {
  it.each(["k", "in"])("shows only current names starting with %s", (query) => {
    const starting = loadCompanies()
      .filter(({ name }) => name.toLowerCase().startsWith(query))
      .map(({ company_number }) => company_number);
    const { status, results } = runCompanySearch(query);
    expect(status).toBe("matches");
    expect(results.map(({ company }) => company.company_number).sort()).toEqual(starting.sort());
    expect(results.every(({ matchedField }) => matchedField === "name")).toBe(true);
  });

  it("still finds Trading inside longer company names", () => {
    const results = searchCompanies("trading");
    expect(results.some(({ company }) => company.name === "Kaveriya Trading Private Limited")).toBe(true);
    expect(results.some(({ company }) => company.name === "Kaveriya Trading India Private Limited")).toBe(true);
  });

  it("puts names beginning with ind before names containing it elsewhere", () => {
    const results = searchCompanies("ind");
    const startsWithInd = ({ company }: (typeof results)[number]) => company.name.toLowerCase().startsWith("ind");
    const firstOther = results.findIndex((result) => !startsWithInd(result));
    expect(firstOther).toBeGreaterThan(0);
    expect(results.slice(firstOther).some(startsWithInd)).toBe(false);
  });

  it.each(["Privte Limited", "Privtae Limited", "Pv Ltd", "Ldt"])(
    "finds Kaveriya Trading with a typo in %s",
    (ending) => {
      const results = searchCompanies(`Kaveriya Trading ${ending}`);
      expect(results).toHaveLength(6);
      expect(results.every(({ company, reason }) =>
        company.name.startsWith("Kaveriya Trading ") && reason === "suffix spelling",
      )).toBe(true);
    },
  );

  it.each(["tata steels", "qwerty foods"])("returns nothing for %s", (query) => {
    expect(searchCompanies(query)).toHaveLength(0);
  });
});
