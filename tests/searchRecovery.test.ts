import { describe, expect, it } from "vitest";
import { searchCompanies } from "../src/search";

describe("search query recovery", () => {
  it.each(["Kaveria Trading Ltd", "Trading Kaveria", "Kaveriya Trading Company"])(
    "finds all six Kaveriya Trading records for %s",
    (query) => {
      const results = searchCompanies(query);
      expect(results).toHaveLength(6);
      expect(results.every(({ company }) => company.name.startsWith("Kaveriya Trading "))).toBe(true);
    },
  );

  it("ranks a misspelled name with a different suffix as a suffix fallback", () => {
    const results = searchCompanies("Kaveria Trading Ltd");
    expect(results[0]).toMatchObject({ reason: "suffix difference", editDistance: 1 });
  });

  it("recognizes a full company number with spaces as exact", () => {
    expect(searchCompanies("U63241 UP2023 PTC100000")).toEqual([
      expect.objectContaining({
        reason: "company number",
        matchedValue: "U63241UP2023PTC100000",
      }),
    ]);
  });

  it.each(["asdfghjkl", "qwerty foods", "tata steels"])("keeps %s empty", (query) => {
    expect(searchCompanies(query)).toEqual([]);
  });
});
