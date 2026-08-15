import { query } from "@anthropic-ai/claude-agent-sdk";
import { loadLeads, saveLeads, type LeadRecord } from "../mcp-server/src/leadsStore.js";
import { loadCompanyResearch, findCompanyResearch } from "../mcp-server/src/companyStore.js";
import { stripJsonFence } from "./stripJsonFence.js";

const LEADS_PATH = "data/leads.json";
const COMPANIES_PATH = "data/companies.json";

const SYSTEM_PROMPT = `You judge whether reaching back out to each recruiter is worthwhile, given both their own career trajectory and what's now known about the company they currently work at.

Weight the person's seniority/hiring influence (e.g. Head of People, VP Talent, Director of Recruiting are strong signals regardless of company size - they often have more hiring influence than a line recruiter) and the company's growth trajectory (a well-funded, actively growing company - recent funding round, expanding headcount - is a stronger target than a stagnant or struggling one, even if it's less famous) more heavily than raw company name recognition or size alone. Leaving recruiting for a more senior HR/people-leadership role is not, by itself, a reason to discount someone.

You'll be given a JSON array of candidates, each with: conversationId, recruiterName, companyAtOutreach, currentCompany, currentRole, and (if available) company research: fundingStage, employeeCountEstimate, growthAssessment.

Respond with ONLY a JSON array, no other text, one entry per candidate in the same order:
[{"conversationId": string, "worthContacting": boolean, "reason": string, "companyGrowthStage": string or null}]`;

/**
 * Re-scores every lead's worthContacting verdict using both the recruiter's
 * own facts (already gathered by orchestrateLeads.ts) and company research
 * (already gathered by orchestrateCompanyResearch.ts) - a single bounded
 * batch call, no tools needed, since all the data is already on hand. This
 * replaces the earlier prestige-leaning heuristic baked into
 * recruiter-researcher.md with a judgment informed by actual funding/growth
 * signals - see DECISIONS.md.
 */
export async function recomputeVerdicts(): Promise<void> {
  const leads = loadLeads(LEADS_PATH);
  const companies = loadCompanyResearch(COMPANIES_PATH);

  const candidates = leads
    .filter((l) => l.currentCompany)
    .map((l) => {
      const research = findCompanyResearch(companies, l.currentCompany!);
      return {
        conversationId: l.conversationId,
        recruiterName: l.recruiterName,
        companyAtOutreach: l.companyAtOutreach,
        currentCompany: l.currentCompany,
        currentRole: l.currentRole,
        fundingStage: research?.fundingStage ?? null,
        employeeCountEstimate: research?.employeeCountEstimate ?? null,
        growthAssessment: research?.growthAssessment ?? null,
      };
    });

  if (candidates.length === 0) {
    console.log("No candidates with a current company to re-evaluate.");
    return;
  }

  let resultText = "";
  for await (const message of query({
    prompt: JSON.stringify(candidates),
    options: {
      systemPrompt: SYSTEM_PROMPT,
      tools: [],
      maxTurns: 1,
    },
  })) {
    if (message.type === "result" && message.subtype === "success") {
      resultText = message.result;
    }
  }

  let verdicts: Array<{ conversationId: string; worthContacting: boolean; reason: string; companyGrowthStage: string | null }> = [];
  try {
    verdicts = JSON.parse(stripJsonFence(resultText));
  } catch (err) {
    console.error("recomputeVerdicts: model returned non-JSON output:", err, resultText);
    return;
  }

  let updated = leads;
  for (const verdict of verdicts) {
    const existing = updated.find((l) => l.conversationId === verdict.conversationId);
    if (!existing) {
      console.error(`recomputeVerdicts: got a verdict for unknown conversationId ${verdict.conversationId}, skipping`);
      continue;
    }
    const merged: LeadRecord = {
      ...existing,
      worthContacting: verdict.worthContacting,
      reason: verdict.reason,
      companyGrowthStage: verdict.companyGrowthStage,
    };
    updated = updated.filter((l) => l.conversationId !== verdict.conversationId).concat(merged);
  }

  saveLeads(LEADS_PATH, updated);
  console.log(`Updated verdicts for ${verdicts.length} of ${candidates.length} lead(s).`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  recomputeVerdicts();
}
