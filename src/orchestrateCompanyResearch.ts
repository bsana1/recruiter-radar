import { readFileSync } from "node:fs";
import { query } from "@anthropic-ai/claude-agent-sdk";
import { companyResearchServer } from "./recordCompanyResearchTool.js";
import { loadLeads } from "../mcp-server/src/leadsStore.js";
import { loadCompanyResearch, findCompanyResearch } from "../mcp-server/src/companyStore.js";

const RESEARCHER_PROMPT = readFileSync("agents/company-researcher.md", "utf-8");
const LEADS_PATH = "data/leads.json";
const COMPANIES_PATH = "data/companies.json";

/**
 * Researches every unique current company across all recorded leads that
 * hasn't been researched yet - funding stage, size, growth trajectory.
 * Same proven pattern as orchestrateLeads.ts (parallel subagents, run_in_
 * background: false, persist via a record tool) rather than one giant
 * multi-phase prompt - splitting into a separate script keeps each
 * orchestration run simple enough to debug if something goes wrong.
 *
 * Exported so findLeads.ts can call this as one step in a plain sequential
 * pipeline.
 */
export async function researchCompanies() {
  const leads = loadLeads(LEADS_PATH);
  const uniqueCompanies = [...new Set(leads.map((l) => l.currentCompany).filter((c): c is string => !!c))];

  const existingResearch = loadCompanyResearch(COMPANIES_PATH);
  const newCompanies = uniqueCompanies.filter((c) => !findCompanyResearch(existingResearch, c));

  console.log(
    `${uniqueCompanies.length} unique current company/companies across ${leads.length} leads; ${uniqueCompanies.length - newCompanies.length} already researched, ${newCompanies.length} new to research.`
  );

  if (newCompanies.length === 0) {
    console.log("Nothing new to research.");
    return;
  }

  const companyList = newCompanies.map((c) => `- ${c}`).join("\n");

  const prompt = `Here is a list of companies to research:

${companyList}

For each one, use the company-researcher subagent to find its size, funding stage, and growth trajectory. Launch all of the research in parallel - call the Task tool for every company in the same turn rather than one at a time. IMPORTANT: launch each one with run_in_background set to false - they must run synchronously (still in parallel with each other), since record_company_research won't work otherwise.

Once all the research is back (each subagent should have called record_company_research), give a short summary.`;

  console.log(`\nHanding ${newCompanies.length} compan${newCompanies.length === 1 ? "y" : "ies"} to the orchestrator...\n`);

  for await (const message of query({
    prompt,
    options: {
      agents: {
        "company-researcher": {
          description: "Researches one company's size, funding stage, and growth trajectory via web search.",
          prompt: RESEARCHER_PROMPT,
          tools: ["WebSearch", "WebFetch", "mcp__companies__record_company_research"],
          model: "sonnet",
        },
      },
      mcpServers: { companies: companyResearchServer },
      tools: ["Task", "WebSearch", "WebFetch", "mcp__companies__record_company_research"],
      allowedTools: ["Task", "WebSearch", "WebFetch", "mcp__companies__record_company_research"],
      maxTurns: 40,
    },
  })) {
    if (message.type === "assistant") {
      for (const block of message.message.content) {
        if (block.type === "tool_use" && (block.name === "Task" || block.name === "Agent")) {
          const input = block.input as { subagent_type?: string; description?: string };
          console.log(`-> spawning ${input.subagent_type ?? "subagent"}: ${input.description ?? ""}`);
        }
        if (block.type === "text" && block.text.trim()) {
          console.log(block.text);
        }
      }
    }

    if (message.type === "result" && message.subtype === "success") {
      console.log("\n=== Orchestrator summary ===\n");
      console.log(message.result);
    }
  }

  const finalResearch = loadCompanyResearch(COMPANIES_PATH);
  console.log(`\n=== Company research (${finalResearch.length} total) ===\n`);
  for (const c of finalResearch) {
    console.log(`${c.companyName}: ${c.fundingStage ?? "unknown stage"}, ${c.employeeCountEstimate ?? "unknown size"} — ${c.growthAssessment}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  researchCompanies();
}
