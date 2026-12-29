import { describe, expect, it } from "vitest";
import { searchCompanies } from "../src/search";
import { groupBestMatchResults, sortResults } from "../src/search/rank";

describe("search refinements", () => {
  it("finds all six Kaveriya Trading companies despite a different legal suffix", () => {
    const results = searchCompanies("Kaveriya Trading Ltd");
    expect(results).toHaveLength(6);
    expect(results.every(({ company, reason }) =>
      company.name.startsWith("Kaveriya Trading ") && reason === "suffix difference",
    )).toBe(true);
  });

  it("keeps an exact name above matches with a different legal suffix", () => {
    const results = searchCompanies("Manthan Logistics Ltd");
    expect(results[0]).toMatchObject({
      company: { name: "Manthan Logistics Limited" },
      reason: "exact current name",
    });
    expect(results.slice(1)).toHaveLength(6);
    expect(results.slice(1).every(({ reason }) => reason === "suffix difference")).toBe(true);
  });

  it.each(["Trading Kaveriya", "M/s Kaveriya Trading", "M/S. Kaveriya Trading"])(
    "finds Kaveriya Trading for %s",
    (query) => {
      const results = searchCompanies(query);
      expect(results).toHaveLength(6);
      expect(results.every(({ company }) => company.name.startsWith("Kaveriya Trading "))).toBe(true);
    },
  );

  it.each(["U63241", "PTC100000"])("finds Chandika Textiles by company number fragment %s", (query) => {
    expect(searchCompanies(query)).toEqual([
      expect.objectContaining({
        reason: "partial company number",
        matchedField: "company_number",
        matchedValue: "U63241UP2023PTC100000",
      }),
    ]);
  });

  it.each(["sahyadri", "sahyadrixa"])(
    "puts current-name matches before former-name matches for %s",
    (query) => {
      const results = searchCompanies(query);
      const oldNameIndex = results.findIndex(({ matchedField }) => matchedField === "old_name");
      expect(oldNameIndex).toBeGreaterThan(0);
      expect(results.slice(oldNameIndex).every(({ matchedField }) => matchedField === "old_name")).toBe(true);
      expect(results.slice(oldNameIndex).some(({ company }) =>
        company.company_number === "U32547RJ2023PTC168911",
      )).toBe(true);
    },
  );

  it("trims whitespace around a short prefix", () => {
    const results = searchCompanies("a");
    expect(results.length).toBeGreaterThan(0);
    expect(searchCompanies(" a ")).toEqual(results);
  });

  it("groups all five identical Manthan names under Best match", () => {
    const results = searchCompanies("Manthan Logistics");
    const bestMatch = groupBestMatchResults(sortResults(results, "best-match"));
    expect(bestMatch).toHaveLength(7);
    expect(bestMatch.slice(0, 5).map(({ company }) => company.name)).toEqual(
      Array(5).fill("Manthan Logistics Private Limited"),
    );
    expect(bestMatch[5].company.name).toBe("Manthan Logistics Limited");
  });

  it.each(["asdfghjkl", "qwerty foods"])("keeps unrelated query %s empty", (query) => {
    expect(searchCompanies(query)).toEqual([]);
  });
});
