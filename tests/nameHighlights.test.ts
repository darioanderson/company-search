import { describe, expect, it } from "vitest";
import { nameHighlights } from "../src/nameHighlights";

function marked(name: string, query: string, fuzzy = false) {
  return nameHighlights(name, query, fuzzy).map(([start, end]) => name.slice(start, end));
}

describe("name highlights", () => {
  it("preserves the displayed casing and spacing", () => {
    expect(marked("Bluepeak Infra India Limited", "bluepeakinfra")).toEqual(["Bluepeak Infra"]);
    expect(marked("Girnar Chemicals Limited", "girnar")).toEqual(["Girnar"]);
    expect(marked("Kaveriya Trading Private Limited", "k")).toEqual(["K"]);
  });

  it("marks matching words in their displayed order", () => {
    expect(marked("Kaveriya Trading Private Limited", "Trading Kaveriya")).toEqual(["Kaveriya", "Trading"]);
  });

  it("marks the shared part of a close spelling", () => {
    expect(marked("Kaveriya Trading Private Limited", "Kaveria Trading", true)).toEqual(["Kaveri", "Trading"]);
  });

  it("marks former names as written and skips unrelated text", () => {
    expect(marked("Everline Foods Pvt Ltd", "Everline Foods Private Limited")).toEqual(["Everline", "Foods", "Pvt", "Ltd"]);
    expect(marked("Chandika Textiles Private Limited", "asdfghjkl")).toEqual([]);
  });
});
