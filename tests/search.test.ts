import { describe, expect, it } from "vitest";
import { loadCompanies } from "../src/data/loadCompanies";
import { searchCompanies } from "../src/search";

describe("company search", () => {
  it("loads all 600 companies and keeps their company numbers", () => {
    const companies = loadCompanies();
    expect(companies).toHaveLength(600);
    expect(new Set(companies.map(({ company_number }) => company_number)).size).toBe(600);
    expect(companies.find(({ company_number }) => company_number === "U63241UP2023PTC100000"))
      .toMatchObject({ old_name: null, paid_up_capital_inr: 14200000 });
  });

  it("finds all six Kaveriya Trading companies from a misspelling", () => {
    const matches = searchCompanies("Kaveria Trading").filter(({ company }) =>
      company.name.startsWith("Kaveriya Trading "),
    );

    expect(matches.map(({ company }) => company.company_number)).toEqual([
      "U80190KA2024PTC165760",
      "U36548UP1993PTC155348",
      "U34950MH2019PTC101370",
      "U66002MH2011PTC161650",
      "U63583TN2003PTC100274",
      "U50182KA1985PTC129592",
    ]);
    for (const match of matches) {
      expect(match).toMatchObject({ reason: "close spelling", editDistance: 1 });
    }
  });

  it.each(["Everline Foods Pvt Ltd", "Everline Foods Private Limited"])(
    "finds Quillon Agro India by its old name for %s",
    (query) => {
      expect(searchCompanies(query)[0]).toMatchObject({
        company: {
          company_number: "U91543WB1991PTC100411",
          name: "Quillon Agro India Private Limited",
        },
        reason: "old name",
        matchedField: "old_name",
        matchedValue: "Everline Foods Pvt Ltd",
      });
    },
  );

  it("gives an exact company number exclusive priority", () => {
    expect(searchCompanies("U63241UP2023PTC100000")).toEqual([
      expect.objectContaining({
        company: expect.objectContaining({
          company_number: "U63241UP2023PTC100000",
          name: "Chandika Textiles Private Limited",
        }),
        reason: "company number",
      }),
    ]);
  });

  it("returns all seven Manthan Logistics companies in rank order", () => {
    const matches = searchCompanies("Manthan Logistics");
    expect(matches.map(({ company, reason }) => [company.company_number, reason])).toEqual([
      ["U10578RJ2006PTC147813", "exact current name"],
      ["U98736TG2000PTC157129", "exact current name"],
      ["U16488TG1997PTC100685", "exact current name"],
      ["U41667KA1994PTC104110", "exact current name"],
      ["U10105KL2018PLC137675", "exact current name"],
      ["U36240MH2012PTC125756", "exact current name"],
      ["U42931RJ2008PTC175761", "partial name"],
    ]);
  });

  it("ranks a current name before another company's identical former name", () => {
    const matches = searchCompanies("Harbourly Electricals Private Limited");
    const current = matches.findIndex(({ company }) => company.company_number === "U78609RJ2019PTC145210");
    const former = matches.findIndex(({ company }) => company.company_number === "U16488TG1997PTC100685");
    expect(current).toBeGreaterThanOrEqual(0);
    expect(former).toBeGreaterThan(current);
    expect(matches[current].reason).toBe("exact current name");
    expect(matches[former].reason).toBe("old name");
    expect(new Set(matches.map(({ company }) => company.company_number)).size).toBe(matches.length);
  });

  it("finds Girnar as part of a company name", () => {
    expect(searchCompanies("girnar")).toContainEqual(expect.objectContaining({
      company: expect.objectContaining({ name: "Girnar Chemicals Limited" }),
      reason: "partial name",
      matchedField: "name",
    }));
  });

  it.each([
    { label: "unrelated text", query: "asdfghjkl" },
    { label: "empty input", query: "" },
    { label: "whitespace", query: "   " },
  ])("returns no results for $label", ({ query }) => {
    expect(searchCompanies(query)).toEqual([]);
  });

  it("returns no results for 500 random letters", () => {
    let seed = 42;
    const query = Array.from({ length: 500 }, () => {
      seed = (Math.imul(seed, 1_664_525) + 1_013_904_223) >>> 0;
      return String.fromCharCode(97 + (seed >>> 16) % 26);
    }).join("");

    expect(searchCompanies(query)).toEqual([]);
  });
});
