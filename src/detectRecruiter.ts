import type { RawMessage, MessageContext, RecruiterClassification } from "./types.js";

/**
 * YOUR PIECE. Decide whether `message` is a recruiter reaching out about a job,
 * as opposed to a personal message, a bare connection-request note, spam, or
 * anything else that happens to land in a LinkedIn inbox.
 *
 * You've seen more real recruiter outreach than any heuristic Claude could
 * guess at - this is the one part of the pipeline where your judgment is
 * genuinely the better source of truth. Some things worth thinking about
 * (not a checklist you need to satisfy exactly, just starting points):
 *
 * - What words/phrases show up almost every time in real recruiter cold-opens?
 *   ("role", "opportunity", "reaching out", "position", a company name early on...)
 * - `context.isFirstMessageInConversation` matters - a *follow-up* message
 *   ("just checking in on my last note") might not repeat those keywords but
 *   is still clearly recruiter outreach given what came before.
 * - `context.isFromBernardo` should probably short-circuit to `false` -
 *   he's never recruiting himself.
 * - Some messages will be genuinely ambiguous (an old colleague who became a
 *   recruiter, writing casually). It's fine - even good - for `confidence` to
 *   come back low on those rather than forcing a confident wrong answer.
 * - You don't have to get this perfect in one pass. Run `npm run test:detect`
 *   after each change and see which of the sample cases in
 *   test/detectRecruiter.test.ts pass. Add your own cases from messages
 *   you actually remember getting - that's better test data than anything
 *   Claude can invent.
 */
export function classifyMessage(
  message: RawMessage,
  context: MessageContext
): RecruiterClassification {
  // TODO: replace this placeholder with real logic.
  return {
    isRecruiterOutreach: false,
    confidence: 0,
    reason: "not implemented yet",
  };
}
