import { describe, expect, it } from "vitest";
import { searchCompanies } from "../src/search";

describe("misspelled legal suffixes", () => {
  it("finds all six Kaveriya Trading records for Private Limted", () => {
    const results = searchCompanies("Kaveriya Trading Private Limted");
    expect(results).toHaveLength(6);
    expect(results.every(({ company, reason }) =>
      company.name.startsWith("Kaveriya Trading ") && reason === "suffix spelling",
    )).toBe(true);
  });

  it("finds Chandika Infra by its former name for Vasundhra Trading Pvt Ld", () => {
    expect(searchCompanies("Vasundhra Trading Pvt Ld")).toEqual([
      expect.objectContaining({
        company: expect.objectContaining({ name: "Chandika Infra Private Limited" }),
        matchedField: "old_name",
        matchedValue: "Vasundhra Trading Private Limited",
        reason: "suffix spelling",
        editDistance: 1,
      }),
    ]);
  });

  it.each(["tata steels", "qwerty foods", "tata steels private limted", "qwerty foods pvt ld", "pvt ld"])(
    "does not widen matching for %s",
    (query) => {
      expect(searchCompanies(query)).toEqual([]);
    },
  );
});
