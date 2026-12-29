import { describe, expect, it } from "vitest";
import { loadCompanies } from "../src/data/loadCompanies";
import { createCompanySuggester } from "../src/search/suggest";

const suggest = createCompanySuggester(loadCompanies().map(({ name }) => name));

describe("company name suggestions", () => {
  it.each([
    ["c", /^Chandika /],
    ["ch", /^Chandika /],
    ["in", /^Indrayani /],
    ["t", /^Tarangini /],
    ["lo", /^Lotusfield /],
    ["gie", /^Girnar /],
  ])("keeps the expected first suggestion for %s", (query, expected) => {
    expect(suggest(query)[0]).toMatch(expected);
  });

  it("keeps later-word matches below first-word prefixes for a one-word query", () => {
    const examples = createCompanySuggester(["Aarohan Chemicals Limited", "Chandika Textiles Limited"]);
    expect(examples("ch")).toEqual(["Chandika Textiles Limited", "Aarohan Chemicals Limited"]);
  });

  it("keeps score-based ordering when more than one word is typed", () => {
    const names = ["Aarohan Ch Trading Limited", "Chandika Trading Limited"];
    const examples = createCompanySuggester(names);
    expect(examples("ch trading")).toEqual(names);
    expect(examples("ch ltd")).toEqual(names);
  });

  it.each([
    ["genar", /^Girnar /],
    ["grnr", /^Girnar /],
    ["girnar f", /^Girnar Foods /],
    ["genar stel", /^Girnar Steels /],
    ["trading kav", /^Kaveriya Trading /],
  ])("suggests the expected company names for %s", (query, expected) => {
    const names = suggest(query);
    expect(names[0]).toMatch(expected);
    expect(names.length).toBeLessThanOrEqual(6);
    expect(new Set(names).size).toBe(names.length);
  });

  it("falls back to the Girnar family when xyz does not match a name word", () => {
    const names = suggest("girnar xyz");
    expect(names).toHaveLength(6);
    expect(names.every((name) => name.startsWith("Girnar "))).toBe(true);
  });

  it.each([
    ["bx", /^Bluepeak /],
    ["gx", /^Girnar /],
    ["kx foods", /^Kaveriya Foods /],
    ["gix", /^Girnar /],
    ["kavx", /^Kaveriya /],
    ["manx", /^Manthan /],
    ["kavx foods", /^Kaveriya Foods /],
  ])("keeps matching earlier letters for %s", (query, expected) => {
    expect(suggest(query)[0]).toMatch(expected);
  });

  it("keeps the first-word fallback below a match scored by the usual rules", () => {
    const examples = createCompanySuggester(["Kaveriya Foods Limited", "Kavren Flood Limited"]);
    expect(examples("kavx foods")).toEqual(["Kavren Flood Limited", "Kaveriya Foods Limited"]);
  });

  it("does not use the fallback against a later name word", () => {
    const examples = createCompanySuggester(["Orbit Manthan Limited"]);
    expect(examples("manx")).toEqual([]);
  });

  it.each(["xz", "google", "infosys", "tata steels", "qwerty foods"])("suggests nothing for %s", (query) => {
    expect(suggest(query)).toEqual([]);
  });

  it("ignores legal and geographic words and keeps distinct registered names", () => {
    expect(suggest("Girnar Pvt Ltd India")).toEqual(suggest("Girnar"));
    expect(suggest("Private Pvt Limited Ltd India")).toEqual([]);
  });

  it("assigns typed words to different name words and prefers their original order", () => {
    const examples = createCompanySuggester(["Alpha Orbit Limited", "Orbit Alpha Limited", "Alpha Alpha Limited"]);
    expect(examples("alpha orbit").slice(0, 2)).toEqual(["Alpha Orbit Limited", "Orbit Alpha Limited"]);
    expect(examples("alpha alpha")).toEqual(["Alpha Alpha Limited"]);
  });
});
