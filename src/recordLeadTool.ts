import { tool, createSdkMcpServer } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { loadLeads, saveLeads, upsertLead } from "../mcp-server/src/leadsStore.js";

const LEADS_PATH = "data/leads.json";

/**
 * Lets the recruiter-researcher subagent persist a finding directly as
 * structured data instead of only describing it in prose. The orchestrator's
 * final report is nice to read, but this is what makes the leads list a
 * reliable, machine-readable deliverable rather than something we'd have to
 * re-parse out of markdown afterward.
 */
const recordLead = tool(
  "record_lead",
  "Persists one researched recruiter lead - call this once you've finished researching a recruiter's current employment status, in addition to describing your findings.",
  {
    conversationId: z.string(),
    messageDate: z.string(),
    recruiterName: z.string(),
    recruiterProfileUrl: z.string().nullable(),
    companyAtOutreach: z.string(),
    currentCompany: z.string().nullable(),
    currentRole: z.string().nullable(),
    worthContacting: z.boolean(),
    reason: z.string(),
    confidence: z.number(),
  },
  async (args) => {
    const leads = loadLeads(LEADS_PATH);
    const updated = upsertLead(leads, { ...args, researchedAt: new Date().toISOString() });
    saveLeads(LEADS_PATH, updated);
    return { content: [{ type: "text", text: `Recorded lead for ${args.recruiterName}.` }] };
  }
);

export const leadsServer = createSdkMcpServer({
  name: "leads",
  tools: [recordLead],
});
