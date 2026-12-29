import { describe, expect, it } from "vitest";
import { formatIncorporationDate, formatPaidUpCapital } from "../src/formatCompanyDetails";
import { searchCompanies } from "../src/search";

describe("company detail formatting", () => {
  it("shows distinct incorporation dates and capital for the Devgiri Agro duplicates", () => {
    const matches = searchCompanies("Devgiri Agro Private Limited")
      .filter(({ reason }) => reason === "exact current name");

    expect(matches.map(({ company }) => [
      company.state,
      company.status,
      formatIncorporationDate(company.incorporated),
      formatPaidUpCapital(company.paid_up_capital_inr),
    ])).toEqual([
      ["Uttar Pradesh", "Active", "25 May 2008", "₹15 lakh"],
      ["Uttar Pradesh", "Active", "19 Feb 1997", "₹1.29 crore"],
    ]);
  });

  it.each([
    [0, "₹0"],
    [99_000, "₹99,000"],
    [100_000, "₹1 lakh"],
    [10_000_000, "₹1 crore"],
  ])("formats ₹%i using Indian units", (amount, expected) => {
    expect(formatPaidUpCapital(amount)).toBe(expected);
  });
});
