import { describe, expect, it } from "vitest";
import { runCompanySearch } from "../src/search";
import { maxQueryLength } from "../src/search/query";

const chandikaNumber = "U63241UP2023PTC100000";

describe("company search edge cases", () => {
  it.each([
    "U63241UP2023PTC10000",
    "U63241UP2023PTC1000000",
    "U63241UP2023PTC100001",
    "U63241UP2032PTC100000",
  ])("suggests Chandika Textiles for the one-edit company number %s", (query) => {
    const { status, results } = runCompanySearch(query);

    expect(status).toBe("matches");
    expect(results).toEqual([
      expect.objectContaining({
        company: expect.objectContaining({ name: "Chandika Textiles Private Limited" }),
        matchedField: "company_number",
        matchedValue: chandikaNumber,
        reason: "close company number",
        editDistance: 1,
      }),
    ]);
  });

  it("keeps a lowercase company number an exact match", () => {
    const { results } = runCompanySearch(chandikaNumber.toLowerCase());
    expect(results).toEqual([
      expect.objectContaining({ matchedValue: chandikaNumber, reason: "company number", editDistance: 0 }),
    ]);
  });

  it.each(["bluepeakinfra", "blue peak infra"])("finds Bluepeak Infra despite spacing in %s", (query) => {
    const { results } = runCompanySearch(query);

    expect(results).toHaveLength(3);
    expect(results.map(({ company }) => company.company_number)).toEqual([
      "U20298TN2003PTC150690", "U26441RJ1988PLC100137", "U86225WB2009PTC173706",
    ]);
    expect(results.every(({ reason }) => reason === "spacing difference")).toBe(true);
  });

  it("finds Yashodeep Agro with two missing letters and an unchanged word", () => {
    const { results } = runCompanySearch("yshodep agro");

    expect(results).toHaveLength(7);
    expect(results.every(({ company, reason, editDistance }) =>
      company.name.startsWith("Yashodeep Agro ") && reason === "close spelling" && editDistance === 2,
    )).toBe(true);
  });

  it.each(["pvt ltd", "Pvt. Ltd.", "PRIVATE LIMITED", "Ltd"])(
    "asks for more of the name when the query is only %s",
    (query) => {
      expect(runCompanySearch(query)).toEqual({ status: "needs-name", results: [] });
    },
  );

  it.each(["!!!", "<b>test</b>", "asdfghjkl", "qwerty foods", "U63241UP2023PTC100099"])(
    "returns no results for %s",
    (query) => {
      expect(runCompanySearch(query)).toEqual({ status: "no-results", results: [] });
    },
  );

  it("reports pasted text that exceeds the limit", () => {
    expect(runCompanySearch("abcdefghij".repeat(50))).toEqual({ status: "too-long", results: [] });
    expect(runCompanySearch("x".repeat(maxQueryLength)).status).toBe("no-results");
    expect(runCompanySearch("x".repeat(maxQueryLength + 1)).status).toBe("too-long");
  });

  it.each(["", "   "])("returns the empty state for a blank input %j", (query) => {
    expect(runCompanySearch(query)).toEqual({ status: "empty", results: [] });
  });
});
