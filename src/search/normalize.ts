const limitedSuffix = /(?:^| )(?:private limited|limited)$/;

export function normalizeName(name: string): string {
  return name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/(^| )(?:pvt|private) (?:ltd|limited)$/, "$1private limited")
    .replace(/(^| )ltd$/, "$1limited");
}

export function withoutLegalSuffix(name: string): string {
  return name.replace(limitedSuffix, "");
}
