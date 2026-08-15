import { tool, createSdkMcpServer } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { loadCompanyResearch, saveCompanyResearch, upsertCompanyResearch } from "../mcp-server/src/companyStore.js";

const COMPANIES_PATH = "data/companies.json";

/**
 * Lets the company-researcher subagent persist a finding as structured
 * data, same reasoning as recordLeadTool.ts - a reliable stored record
 * beats re-parsing prose later. Must be launched with run_in_background:
 * false on the Task call, same as recruiter-researcher - see DECISIONS.md.
 */
const recordCompanyResearch = tool(
  "record_company_research",
  "Persists research on one company's size, funding, and growth trajectory - call this once you've finished researching a company.",
  {
    companyName: z.string(),
    employeeCountEstimate: z.string().nullable(),
    fundingStage: z.string().nullable(),
    latestFundingAmount: z.string().nullable(),
    latestFundingDate: z.string().nullable(),
    growthAssessment: z.string(),
    confidence: z.number(),
  },
  async (args) => {
    const records = loadCompanyResearch(COMPANIES_PATH);
    const updated = upsertCompanyResearch(records, { ...args, researchedAt: new Date().toISOString() });
    saveCompanyResearch(COMPANIES_PATH, updated);
    return { content: [{ type: "text", text: `Recorded company research for ${args.companyName}.` }] };
  }
);

export const companyResearchServer = createSdkMcpServer({
  name: "companies",
  tools: [recordCompanyResearch],
});
