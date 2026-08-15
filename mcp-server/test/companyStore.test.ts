// Test harness for companyStore - no dependencies, run directly (part of `npm test`).
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadCompanyResearch, saveCompanyResearch, upsertCompanyResearch, findCompanyResearch, type CompanyResearch } from "../src/companyStore.js";

let passed = 0;
let total = 0;

function check(name: string, condition: boolean) {
  total++;
  if (condition) {
    passed++;
    console.log(`ok   ${name}`);
  } else {
    console.log(`FAIL ${name}`);
  }
}

const dir = mkdtempSync(join(tmpdir(), "company-store-test-"));
const path = join(dir, "companies.json");

check("loading a missing file returns an empty array", loadCompanyResearch(path).length === 0);

const record: CompanyResearch = {
  companyName: "Databricks",
  employeeCountEstimate: "5000-10000",
  fundingStage: "Series I",
  latestFundingAmount: "$10B valuation round",
  latestFundingDate: "2024",
  growthAssessment: "High-growth, well-funded leader in AI/data infrastructure.",
  confidence: 0.8,
  researchedAt: new Date().toISOString(),
};

let records = upsertCompanyResearch([], record);
saveCompanyResearch(path, records);
const reloaded = loadCompanyResearch(path);
check("round-trips through save/load", reloaded.length === 1 && reloaded[0].companyName === "Databricks");

const found = findCompanyResearch(reloaded, "databricks");
check("finds a match case-insensitively", found?.companyName === "Databricks");

const foundPadded = findCompanyResearch(reloaded, "  Databricks  ");
check("finds a match ignoring surrounding whitespace", foundPadded?.companyName === "Databricks");

const notFound = findCompanyResearch(reloaded, "Some Other Company");
check("returns null for an unresearched company", notFound === null);

const updated: CompanyResearch = { ...record, employeeCountEstimate: "10000+" };
records = upsertCompanyResearch(reloaded, updated);
check("upsert replaces the existing record rather than appending", records.length === 1 && records[0].employeeCountEstimate === "10000+");

rmSync(dir, { recursive: true, force: true });

console.log(`\n${passed}/${total} passed`);
process.exit(passed === total ? 0 : 1);
