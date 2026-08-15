import { parse } from "csv-parse/sync";
import type { RawMessage } from "./types.js";

interface MessagesCsvRow {
  "CONVERSATION ID": string;
  "CONVERSATION TITLE": string;
  FROM: string;
  "SENDER PROFILE URL": string;
  TO: string;
  "RECIPIENT PROFILE URLS": string;
  DATE: string;
  SUBJECT: string;
  CONTENT: string;
  FOLDER: string;
  ATTACHMENTS: string;
}

/**
 * Parses LinkedIn's messages.csv export into structured records. Handles
 * what a real export actually contains: quoted fields with embedded
 * newlines (most rows), a blank SENDER PROFILE URL on some rows, and the
 * occasional empty CONTENT row - none of those throw, they just come
 * through with null/empty fields for `selectReceivedMessages` to filter on.
 */
export function parseMessagesCsv(csvText: string): RawMessage[] {
  const rows: MessagesCsvRow[] = parse(csvText, {
    columns: true,
    skip_empty_lines: true,
  });

  return rows.map((row) => ({
    conversationId: row["CONVERSATION ID"],
    from: row.FROM,
    senderProfileUrl: row["SENDER PROFILE URL"].trim() || null,
    to: row.TO,
    date: row.DATE,
    subject: row.SUBJECT.trim() || null,
    content: row.CONTENT,
    folder: row.FOLDER,
  }));
}

/**
 * Narrows a full parsed export down to the messages actually worth running
 * through extraction: sent by someone other than Bernardo, not spam, and
 * not blank. Everything else (Bernardo's own replies, SPAM-folder rows, an
 * empty-content row) is dropped here rather than spending an AI call on it.
 */
export function selectReceivedMessages(messages: RawMessage[], bernardoProfileUrl: string): RawMessage[] {
  return messages.filter(
    (m) => m.senderProfileUrl !== bernardoProfileUrl && m.folder !== "SPAM" && m.content.trim().length > 0
  );
}

/**
 * Parses the raw LinkedIn export date format ("2026-08-10 23:40:40 UTC")
 * into a real Date. Not safe to rely on `new Date(raw)` directly - that
 * space-separated "UTC" suffix isn't reliably parsed the same way across JS
 * engines.
 */
export function parseMessageDate(raw: string): Date {
  const isoLike = raw.replace(" ", "T").replace(" UTC", "Z");
  const date = new Date(isoLike);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Unparseable message date: "${raw}"`);
  }
  return date;
}
