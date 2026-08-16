import { readFileSync } from "node:fs";
import { query } from "@anthropic-ai/claude-agent-sdk";
import { runExtractionBatch, PROCESSED_PATH } from "./extractBatch.js";
import { leadsServer } from "./recordLeadTool.js";
import { printLeadsSummary } from "./printLeadsSummary.js";
import { loadLeads, findExistingResearch } from "../mcp-server/src/leadsStore.js";
import { loadProcessedMessages } from "../mcp-server/src/processedStore.js";

const RESEARCHER_PROMPT = readFileSync("agents/recruiter-researcher.md", "utf-8");
const DEFAULT_LIMIT = 20;
const LEADS_PATH = "data/leads.json";

/**
 * The real orchestration piece from ARCHITECTURE.md, as opposed to a
 * hardcoded for-loop: given the candidate list, a top-level agent decides
 * itself how to research them - launching the recruiter-researcher subagent
 * (agents/recruiter-researcher.md) for each one, in parallel via the Task
 * tool, persisting each finding via the record_lead tool as it goes, then
 * synthesizing a report. We don't decide the sequence or do the aggregation
 * here; the agent does.
 *
 * Exported so findLeads.ts can call this as one step in a plain sequential
 * pipeline - see DECISIONS.md for why that's a script calling proven
 * functions, not one bigger agent self-managing every stage. Returns how
 * many new messages were extracted this call, so a caller looping over
 * batches can tell when the backlog is exhausted (fewer than `limit`
 * means there was nothing left to fill the batch).
 */
export async function researchLeads(limit = DEFAULT_LIMIT, csvPath = "data/messages.csv") {
  const batch = await runExtractionBatch(limit, csvPath);

  // Pull candidates from the *full* extraction backlog, not just this run's
  // batch - a candidate extracted in an earlier run whose research never
  // completed (e.g. the subagent crashed, or - as happened once - ran as a
  // background task and its record_lead call silently no-op'd) would
  // otherwise be permanently stranded: extraction-dedup skips it forever,
  // and it was never in *this* batch to be picked up here.
  const allProcessed = loadProcessedMessages(PROCESSED_PATH);
  const allCandidates = allProcessed.filter((p) => p.company && p.recruiterName);

  const existingLeads = loadLeads(LEADS_PATH);
  const newCandidates = allCandidates.filter((c) => !findExistingResearch(existingLeads, c.recruiterProfileUrl));
  const alreadyResearched = allCandidates.length - newCandidates.length;

  console.log(
    `Extracted ${batch.length} new message(s) this run. ${allCandidates.length} candidate(s) total in the backlog; ${alreadyResearched} already researched, ${newCandidates.length} new to research.`
  );

  if (newCandidates.length > 0) {
    const candidateList = newCandidates
      .map(
        (c) =>
          `- ${c.recruiterName} (conversationId: ${c.conversationId}, messageDate: ${c.messageDate}, LinkedIn: ${c.recruiterProfileUrl ?? "unknown"}) - was recruiting for ${c.company} on ${c.messageDate}`
      )
      .join("\n");

    const prompt = `Here is a list of recruiters who reached out to Bernardo in the past:

${candidateList}

For each one, use the recruiter-researcher subagent to find out where they currently work and whether it's worth Bernardo reaching back out. Pass along their conversationId and messageDate so the subagent can record the finding. Launch all of the research in parallel - call the Task tool for every recruiter in the same turn rather than one at a time and waiting in between. IMPORTANT: launch each one with run_in_background set to false - they must run synchronously (still in parallel with each other, just not as detached background tasks), since record_lead won't work otherwise.

Once all the research is back (each subagent should have called record_lead), give a short summary of what you found - you don't need to repeat the full detail, the structured records are already persisted.`;

    console.log(`\nHanding ${newCandidates.length} candidate(s) to the orchestrator...\n`);

    for await (const message of query({
      prompt,
      options: {
        agents: {
          "recruiter-researcher": {
            description:
              "Researches a single recruiter's current employment status via web search, given their name, LinkedIn profile URL, and the company they were recruiting for when they reached out.",
            prompt: RESEARCHER_PROMPT,
            tools: ["WebSearch", "WebFetch", "mcp__leads__record_lead"],
            model: "sonnet",
          },
        },
        mcpServers: { leads: leadsServer },
        // `tools` sets the session's *available* toolset (not just the top-level
        // agent's own tools) - subagents can only be granted tools that are in
        // this list. Learned the hard way: with tools: ["Task"] alone, every
        // subagent (ours and Claude Code's built-in ones) resolved to zero
        // usable tools since WebSearch/WebFetch weren't in the available set.
        tools: ["Task", "WebSearch", "WebFetch", "mcp__leads__record_lead"],
        allowedTools: ["Task", "WebSearch", "WebFetch", "mcp__leads__record_lead"],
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
  }

  return batch.length;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const limit = Number(process.argv[2]) || DEFAULT_LIMIT;
  const csvPath = process.argv[3] ?? "data/messages.csv";
  researchLeads(limit, csvPath).then(() => printLeadsSummary());
}
