import { researchLeads } from "./orchestrateLeads.js";
import { researchCompanies } from "./orchestrateCompanyResearch.js";
import { recomputeVerdicts } from "./recomputeVerdicts.js";
import { printLeadsSummary } from "./printLeadsSummary.js";

const DEFAULT_LIMIT = 20;

/** One pass: extract + research recruiters, research their companies, recompute verdicts. */
async function runOneRound(limit: number, csvPath: string): Promise<number> {
  console.log("\n=== Stage 1/3: extracting messages and researching recruiters ===\n");
  const extractedCount = await researchLeads(limit, csvPath);

  console.log("\n=== Stage 2/3: researching current companies ===\n");
  await researchCompanies();

  console.log("\n=== Stage 3/3: recomputing verdicts ===\n");
  await recomputeVerdicts();

  return extractedCount;
}

/**
 * The one-command entry point. Two modes:
 *   npm run find-leads -- 20     one round, up to 20 new messages
 *   npm run find-leads -- all    keeps looping rounds of DEFAULT_LIMIT until
 *                                 the backlog is exhausted - "let it run,
 *                                 just show me the final list."
 *
 * "all" runs company research and verdict recomputation after every round,
 * not just once at the end - a long unattended run over hundreds of
 * messages could take hours, and if it's interrupted partway, whatever's
 * been processed so far should already have a real, synthesized verdict
 * rather than sitting as raw recruiter facts with no company context.
 */
async function main() {
  const limitArg = process.argv[2];
  const csvPath = process.argv[3] ?? "data/messages.csv";

  if (limitArg === "all") {
    let round = 1;
    while (true) {
      console.log(`\n########## Round ${round} ##########`);
      const extractedCount = await runOneRound(DEFAULT_LIMIT, csvPath);
      if (extractedCount < DEFAULT_LIMIT) {
        console.log("\nNo more unprocessed messages - backlog exhausted.");
        break;
      }
      round++;
    }
  } else {
    const limit = Number(limitArg) || DEFAULT_LIMIT;
    await runOneRound(limit, csvPath);
  }

  printLeadsSummary();
}

main();
