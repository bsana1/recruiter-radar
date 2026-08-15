import { existsSync, readFileSync, writeFileSync } from "node:fs";

/**
 * What we know about a company someone currently works at - the data that
 * replaces raw "is this a prestigious name" guessing with something closer
 * to "is this actually a promising place to land," per Bernardo's steer:
 * a well-funded, growing startup can be a stronger lead than a famous but
 * stagnant company.
 */
export interface CompanyResearch {
  companyName: string;
  employeeCountEstimate: string | null;
  fundingStage: string | null; // e.g. "Series C", "public", "bootstrapped", "unknown"
  latestFundingAmount: string | null;
  latestFundingDate: string | null;
  growthAssessment: string; // short plain-language read: growing/hot, stable, struggling, unknown
  confidence: number; // 0 (couldn't find reliable info) to 1 (very confident)
  researchedAt: string;
}

export function loadCompanyResearch(path: string): CompanyResearch[] {
  if (!existsSync(path)) {
    return [];
  }
  return JSON.parse(readFileSync(path, "utf-8"));
}

export function saveCompanyResearch(path: string, records: CompanyResearch[]): void {
  writeFileSync(path, JSON.stringify(records, null, 2));
}

export function upsertCompanyResearch(records: CompanyResearch[], record: CompanyResearch): CompanyResearch[] {
  const key = normalizeCompanyName(record.companyName);
  const withoutExisting = records.filter((r) => normalizeCompanyName(r.companyName) !== key);
  return [...withoutExisting, record];
}

/**
 * Case/whitespace-insensitive match - a heuristic, not a guarantee. Company
 * names can vary more than this catches (e.g. "Databricks" vs "Databricks
 * Inc."), but exact-after-normalizing is simple and covers the common case.
 */
export function findCompanyResearch(records: CompanyResearch[], companyName: string): CompanyResearch | null {
  const key = normalizeCompanyName(companyName);
  return records.find((r) => normalizeCompanyName(r.companyName) === key) ?? null;
}

function normalizeCompanyName(name: string): string {
  return name.trim().toLowerCase();
}
