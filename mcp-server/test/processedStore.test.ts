// Test harness for processedStore - no dependencies, run directly (part of `npm test`).
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadProcessedMessages, saveProcessedMessages, filterUnprocessed, type ProcessedMessage } from "../src/processedStore.js";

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

const dir = mkdtempSync(join(tmpdir(), "processed-store-test-"));
const path = join(dir, "processed.json");

check("loading a missing file returns an empty array", loadProcessedMessages(path).length === 0);

const record: ProcessedMessage = {
  conversationId: "c1",
  messageDate: "2019-03-14 10:00:00 UTC",
  company: "Acme",
  recruiterName: "Jamie Whitfield",
  recruiterProfileUrl: "https://www.linkedin.com/in/jamie-whitfield",
  role: null,
  confidence: 0.9,
  processedAt: new Date().toISOString(),
};

saveProcessedMessages(path, [record]);
const reloaded = loadProcessedMessages(path);
check("round-trips through save/load", reloaded.length === 1 && reloaded[0].conversationId === "c1");

const candidates = [{ conversationId: "c1" }, { conversationId: "c2" }];
const unprocessed = filterUnprocessed(candidates, reloaded);
check("filters out already-processed conversationIds", unprocessed.length === 1 && unprocessed[0].conversationId === "c2");

rmSync(dir, { recursive: true, force: true });

console.log(`\n${passed}/${total} passed`);
process.exit(passed === total ? 0 : 1);
