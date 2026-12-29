import Papa from "papaparse";
import csv from "../../data/companies.csv?raw";

export interface Company {
  company_number: string;
  name: string;
  old_name: string | null;
  state: string;
  incorporated: string;
  status: string;
  paid_up_capital_inr: number;
}

type CompanyRow = Omit<Company, "old_name" | "paid_up_capital_inr"> & {
  old_name: string;
  paid_up_capital_inr: string;
};

export function loadCompanies(): Company[] {
  const { data, errors } = Papa.parse<CompanyRow>(csv, {
    header: true,
    skipEmptyLines: "greedy",
  });

  if (errors.length > 0) {
    throw new Error(`Cannot load companies.csv: ${errors[0].message}`);
  }

  return data.map((row) => ({
    ...row,
    old_name: row.old_name.trim() || null,
    paid_up_capital_inr: Number(row.paid_up_capital_inr),
  }));
}
