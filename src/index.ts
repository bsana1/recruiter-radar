import { readFileSync } from "node:fs";
import { extractContact } from "./extractContact.js";
import type { RawMessage } from "./types.js";

/**
 * Entry point. For now this runs one message through extraction and prints
 * the result - the full pipeline (pull from MCP server, research, rank)
 * gets built on top of this once mcp-server/ exists.
 */
async function main() {
  const path = process.argv[2];
  if (!path) {
    console.error("Usage: npm run extract -- <path-to-message-content.txt>");
    process.exit(1);
  }

  const content = readFileSync(path, "utf-8");
  const message: RawMessage = {
    conversationId: "manual-test",
    from: "unknown",
    to: "Bernardo Sana",
    date: new Date().toISOString(),
    content,
  };

  const result = await extractContact(message);
  console.log(JSON.stringify(result, null, 2));
}

main();
