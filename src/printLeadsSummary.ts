import { loadLeads } from "../mcp-server/src/leadsStore.js";

const LEADS_PATH = "data/leads.json";

/** Prints the current leads store, best leads first. Shared by orchestrateLeads.ts and findLeads.ts. */
export function printLeadsSummary(): void {
  const leads = loadLeads(LEADS_PATH);
  console.log(`\n=== Leads to contact (${leads.length} total researched) ===\n`);
  for (const lead of leads.sort((a, b) => Number(b.worthContacting) - Number(a.worthContacting))) {
    const now = lead.currentCompany ? `${lead.currentCompany}${lead.currentRole ? ` (${lead.currentRole})` : ""}` : "unknown";
    const growth = lead.companyGrowthStage ? ` [${lead.companyGrowthStage}]` : "";
    console.log(
      `[${lead.worthContacting ? "contact" : "skip   "}] ${lead.recruiterName} — was at ${lead.companyAtOutreach}, now: ${now}${growth} — ${lead.reason}`
    );
  }
}
