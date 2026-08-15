// Test harness for leadsStore - no dependencies, run directly (part of `npm test`).
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadLeads, saveLeads, upsertLead, findExistingResearch, type LeadRecord } from "../src/leadsStore.js";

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

const dir = mkdtempSync(join(tmpdir(), "leads-store-test-"));
const path = join(dir, "leads.json");

check("loading a missing file returns an empty array", loadLeads(path).length === 0);

const lead: LeadRecord = {
  conversationId: "c1",
  messageDate: "2013-06-13 10:00:00 UTC",
  recruiterName: "Jamie Whitfield",
  recruiterProfileUrl: "https://www.linkedin.com/in/jamie-whitfield",
  companyAtOutreach: "Acme Corp",
  currentCompany: "Nimbus Data",
  currentRole: "Sr. Staff Executive Recruiter",
  worthContacting: true,
  reason: "Moved to a notably stronger company.",
  confidence: 0.75,
  researchedAt: new Date().toISOString(),
};

let leads = upsertLead([], lead);
saveLeads(path, leads);
const reloaded = loadLeads(path);
check("round-trips through save/load", reloaded.length === 1 && reloaded[0].recruiterName === "Jamie Whitfield");

const updatedLead: LeadRecord = { ...lead, currentCompany: "Somewhere Else" };
leads = upsertLead(reloaded, updatedLead);
check("upsert replaces the existing record for the same conversation, not appends", leads.length === 1 && leads[0].currentCompany === "Somewhere Else");

const found = findExistingResearch(leads, "https://www.linkedin.com/in/jamie-whitfield");
check("finds existing research by profile URL", found?.recruiterName === "Jamie Whitfield");

const notFound = findExistingResearch(leads, "https://www.linkedin.com/in/someone-else");
check("returns null when the profile URL isn't in the store", notFound === null);

const unknownProfile = findExistingResearch(leads, null);
check("returns null rather than matching when profile URL is unknown", unknownProfile === null);

rmSync(dir, { recursive: true, force: true });

console.log(`\n${passed}/${total} passed`);
process.exit(passed === total ? 0 : 1);
