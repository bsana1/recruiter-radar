// Shared domain types for recruiter-radar. Kept dependency-free and framework-agnostic
// on purpose - these describe the data, not how the SDK or MCP server move it around.

/** One row from LinkedIn's messages.csv, after column-name detection has normalized it. */
export interface RawMessage {
  conversationId: string;
  from: string; // sender display name, as LinkedIn exported it
  to: string; // recipient display name
  date: string; // date string as exported - not yet parsed/validated
  subject?: string;
  content: string;
  folder?: string; // e.g. INBOX, ARCHIVE
}

/** Extra signal about a message's position that content alone can't tell you. */
export interface MessageContext {
  isFirstMessageInConversation: boolean;
  isFromBernardo: boolean; // true if `from` is Bernardo himself (his own replies shouldn't be classified)
}

/**
 * The output of deciding whether a message is recruiter outreach.
 * `confidence` and `reason` exist so a human (or a later pipeline stage) can
 * audit *why* something was classified a certain way - a bare boolean would
 * hide the judgment call.
 */
export interface RecruiterClassification {
  isRecruiterOutreach: boolean;
  confidence: number; // 0 (not at all confident) to 1 (very confident)
  reason: string; // short, human-readable justification
}
