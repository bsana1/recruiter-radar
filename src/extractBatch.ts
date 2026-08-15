import { readFileSync } from "node:fs";
import { parseMessagesCsv, selectReceivedMessages, parseMessageDate } from "../mcp-server/src/parseMessages.js";
import { loadProcessedMessages, saveProcessedMessages, filterUnprocessed } from "../mcp-server/src/processedStore.js";
import { extractContact } from "./extractContact.js";
import type { RawMessage, ExtractedContact } from "./types.js";

const BERNARDO_PROFILE_URL = "https://www.linkedin.com/in/bernardo-sana";
const DEFAULT_LIMIT = 20;
export const PROCESSED_PATH = "data/processed.json";

export interface BatchExtraction {
  conversationId: string;
  date: string;
  senderProfileUrl: string | null;
  extracted: ExtractedContact;
}

/**
 * Parses the real export and extracts company/recruiter/role from the next
 * `limit` not-yet-processed received messages, oldest first. Already-
 * processed conversationIds (tracked in data/processed.json from prior
 * runs) are skipped rather than re-extracted - one AI call per *new*
 * message, so re-running with the same limit makes forward progress
 * through the export instead of repeating the same window.
 *
 * Imports mcp-server's parser directly rather than through an MCP tool call
 * - mcp-server isn't wired up as an actual running MCP server yet. This is
 * a shortcut, not the intended end-state boundary from ARCHITECTURE.md.
 */
export async function runExtractionBatch(limit: number, csvPath = "data/messages.csv"): Promise<BatchExtraction[]> {
  const csv = readFileSync(csvPath, "utf-8");
  const parsed = parseMessagesCsv(csv);
  const received = selectReceivedMessages(parsed, BERNARDO_PROFILE_URL);

  const oldestFirst = [...received].sort(
    (a, b) => parseMessageDate(a.date).getTime() - parseMessageDate(b.date).getTime()
  );

  const processed = loadProcessedMessages(PROCESSED_PATH);
  const unprocessed = filterUnprocessed(oldestFirst, processed);
  const batch = unprocessed.slice(0, limit);
  const results: BatchExtraction[] = [];

  for (const raw of batch) {
    const message: RawMessage = {
      conversationId: raw.conversationId,
      from: raw.from,
      senderProfileUrl: raw.senderProfileUrl,
      to: raw.to,
      date: raw.date,
      subject: raw.subject ?? undefined,
      content: raw.content,
      folder: raw.folder,
    };

    const extracted = await extractContact(message);
    results.push({
      conversationId: raw.conversationId,
      date: raw.date,
      senderProfileUrl: raw.senderProfileUrl,
      extracted,
    });

    // Save after every message, not just at the end, so an interrupted
    // batch doesn't lose already-completed extraction work.
    processed.push({
      conversationId: raw.conversationId,
      messageDate: raw.date,
      company: extracted.company,
      recruiterName: extracted.recruiterName,
      recruiterProfileUrl: raw.senderProfileUrl,
      role: extracted.role,
      confidence: extracted.confidence,
      processedAt: new Date().toISOString(),
    });
    saveProcessedMessages(PROCESSED_PATH, processed);
  }

  return results;
}

async function main() {
  const limit = Number(process.argv[2]) || DEFAULT_LIMIT;
  const csvPath = process.argv[3] ?? "data/messages.csv";

  const results = await runExtractionBatch(limit, csvPath);
  console.log(`Extracted from ${results.length} new received message(s) (oldest unprocessed first)...\n`);

  for (const r of results) {
    const when = parseMessageDate(r.date).toISOString().slice(0, 10);
    if (r.extracted.company) {
      console.log(
        `${when}  ${r.extracted.company} — ${r.extracted.recruiterName ?? "unknown recruiter"} — ${r.extracted.role ?? "role unknown"} (confidence ${r.extracted.confidence})`
      );
    } else {
      console.log(`${when}  (nothing extracted, confidence ${r.extracted.confidence})`);
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
