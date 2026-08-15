// Structured shape of data the mcp-server layer produces. Kept as its own
// copy rather than importing from the top-level src/types.ts - the two
// layers only talk to each other through data (MCP tool calls), not shared
// TS imports, matching the deterministic-server/agent-orchestrator split in
// ARCHITECTURE.md.

/** One row from LinkedIn's messages.csv, after CSV parsing has normalized blank fields to null. */
export interface RawMessage {
  conversationId: string;
  from: string;
  senderProfileUrl: string | null; // blank for a small fraction of real rows
  to: string;
  date: string; // raw as exported, e.g. "2026-08-10 23:40:40 UTC" - use parseMessageDate, not `new Date()` directly
  subject: string | null;
  content: string;
  folder: string; // observed values: INBOX, ARCHIVE, SPAM - not assumed exhaustive
}
