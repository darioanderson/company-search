const incorporationDate = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const crore = 10_000_000;
const lakh = 100_000;

export function formatIncorporationDate(date: string): string {
  return incorporationDate.format(new Date(date));
}

export function formatPaidUpCapital(amount: number): string {
  if (amount >= crore) return `${rupees.format(amount / crore)} crore`;
  if (amount >= lakh) return `${rupees.format(amount / lakh)} lakh`;
  return rupees.format(amount);
}
