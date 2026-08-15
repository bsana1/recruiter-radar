import { query } from "@anthropic-ai/claude-agent-sdk";
import type { RawMessage, ExtractedContact } from "./types.js";
import { stripJsonFence } from "./stripJsonFence.js";

const SYSTEM_PROMPT = `You extract structured data from a single LinkedIn message sent to Bernardo. The sender might be a recruiter reaching out about a job, or might be someone else entirely (a friend, a bare connection request, spam).

Respond with ONLY a JSON object, no other text:
{
  "company": string or null,       // the hiring company mentioned, if any
  "recruiterName": string or null, // the sender's name, only if they're recruiting on behalf of a company
  "role": string or null,          // job title/role mentioned, if any
  "confidence": number             // 0-1, how confident you are this is genuine recruiter outreach
}

If the message isn't recruiter outreach (personal note, bare connection request, spam), return company: null, recruiterName: null, role: null, confidence: 0.`;

/**
 * Pulls company/recruiter/role out of one message, or comes back empty if
 * there's nothing real there. This is the only gate a message passes through
 * on its way into the pipeline - see DECISIONS.md for why there's no
 * separate recruiter-classification step anymore.
 *
 * Uses the Agent SDK's `query()` (auth'd via Bernardo's Claude Pro login,
 * not a separate API key) rather than the raw Messages API - see
 * DECISIONS.md. `tools: []` and `maxTurns: 1` keep this a single bounded
 * call instead of a full agent loop.
 */
export async function extractContact(message: RawMessage): Promise<ExtractedContact> {
  let resultText = "";

  for await (const sdkMessage of query({
    prompt: message.content,
    options: {
      systemPrompt: SYSTEM_PROMPT,
      tools: [],
      maxTurns: 1,
    },
  })) {
    if (sdkMessage.type === "result" && sdkMessage.subtype === "success") {
      resultText = sdkMessage.result;
    }
  }

  let parsed: Partial<Pick<ExtractedContact, "company" | "recruiterName" | "role" | "confidence">> = {};
  try {
    parsed = JSON.parse(stripJsonFence(resultText));
  } catch (err) {
    console.error(`extractContact: model returned non-JSON output for conversation ${message.conversationId}:`, err, resultText);
  }

  return {
    conversationId: message.conversationId,
    date: message.date,
    company: parsed.company ?? null,
    recruiterName: parsed.recruiterName ?? null,
    role: parsed.role ?? null,
    confidence: parsed.confidence ?? 0,
  };
}
