// Shared domain types for recruiter-radar. Kept dependency-free and framework-agnostic
// on purpose - these describe the data, not how the SDK or MCP server move it around.

/** One row from LinkedIn's messages.csv, after column-name detection has normalized it. */
export interface RawMessage {
  conversationId: string;
  from: string; // sender display name, as LinkedIn exported it
  senderProfileUrl?: string | null; // used for recruiter research - more reliable than the name
  to: string; // recipient display name
  date: string; // date string as exported - not yet parsed/validated
  subject?: string;
  content: string;
  folder?: string; // e.g. INBOX, ARCHIVE
}

/**
 * The output of pulling the basics out of one message. Every received message
 * runs through extraction - there's no separate "is this recruiter outreach"
 * step. A message with nothing real in it (a friend's catch-up note, a bare
 * connection request) just comes back with null fields and confidence 0,
 * which is what drops it out of the rest of the pipeline.
 */
export interface ExtractedContact {
  conversationId: string;
  date: string;
  company: string | null;
  recruiterName: string | null;
  role: string | null;
  confidence: number; // 0 (nothing real found) to 1 (very confident)
}

/**
 * The output of researching one recruiter's current employment status -
 * are they still at the company they messaged from, and is reaching back
 * out to them worth it. `worthContacting` is the model's judgment call, not
 * a formula - see CODING_GUIDELINES.md on where judgment vs code lives.
 */
export interface RecruiterResearch {
  recruiterName: string;
  companyAtOutreach: string;
  currentCompany: string | null;
  currentRole: string | null;
  stillAtOriginalCompany: boolean | null; // null if research couldn't tell
  worthContacting: boolean;
  reason: string; // short justification for the judgment
  confidence: number; // 0 (couldn't find reliable info) to 1 (very confident)
}
