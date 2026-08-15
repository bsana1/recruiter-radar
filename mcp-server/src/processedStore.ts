import { existsSync, readFileSync, writeFileSync } from "node:fs";

/**
 * A ledger of which messages have already gone through extraction, so
 * re-running a batch doesn't spend another AI call re-extracting the same
 * message. Records every extraction outcome, not just the ones that found a
 * company - a "nothing here" result is still worth remembering.
 */
export interface ProcessedMessage {
  conversationId: string;
  messageDate: string;
  company: string | null;
  recruiterName: string | null;
  recruiterProfileUrl: string | null;
  role: string | null;
  confidence: number;
  processedAt: string;
}

export function loadProcessedMessages(path: string): ProcessedMessage[] {
  if (!existsSync(path)) {
    return [];
  }
  return JSON.parse(readFileSync(path, "utf-8"));
}

export function saveProcessedMessages(path: string, records: ProcessedMessage[]): void {
  writeFileSync(path, JSON.stringify(records, null, 2));
}

/** Filters a candidate list down to the ones not already in the ledger. */
export function filterUnprocessed<T extends { conversationId: string }>(
  candidates: T[],
  processed: ProcessedMessage[]
): T[] {
  const seen = new Set(processed.map((p) => p.conversationId));
  return candidates.filter((c) => !seen.has(c.conversationId));
}
