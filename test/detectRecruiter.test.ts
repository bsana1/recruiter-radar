// Test harness for classifyMessage - no dependencies, run directly:
//   npm run test:detect
// Add your own cases at the bottom as you remember real messages you got.
// This only checks `isRecruiterOutreach` (true/false) automatically; it also
// prints confidence/reason for each case so you can eyeball whether your
// reasoning makes sense, not just whether the boolean happened to land right.
import { classifyMessage } from "../src/detectRecruiter.js";
import type { RawMessage, MessageContext } from "../src/types.js";

interface Case {
  name: string;
  message: RawMessage;
  context: MessageContext;
  expected: boolean;
}

const cases: Case[] = [
  {
    name: "classic cold recruiter outreach",
    message: {
      conversationId: "c1",
      from: "Jamie Whitfield",
      to: "Bernardo Sana",
      date: "2019-03-14",
      content:
        "Hi Bernardo, I came across your profile and think you'd be a great fit for a Senior Software Engineer role we have open at Acme Corp. Would you be open to a quick chat this week?",
    },
    context: { isFirstMessageInConversation: true, isFromBernardo: false },
    expected: true,
  },
  {
    name: "personal catch-up message from a friend",
    message: {
      conversationId: "c2",
      from: "Marcos Alvarez",
      to: "Bernardo Sana",
      date: "2021-07-02",
      content: "Hey man, long time! How's the family? Saw you moved to Orlando, we should catch up sometime.",
    },
    context: { isFirstMessageInConversation: true, isFromBernardo: false },
    expected: false,
  },
  {
    name: "bare connection request note",
    message: {
      conversationId: "c3",
      from: "Priya Nandan",
      to: "Bernardo Sana",
      date: "2020-01-09",
      content: "I'd like to add you to my professional network on LinkedIn.",
    },
    context: { isFirstMessageInConversation: true, isFromBernardo: false },
    expected: false,
  },
  {
    name: "recruiter follow-up (no keywords repeated, but a real follow-up)",
    message: {
      conversationId: "c1",
      from: "Jamie Whitfield",
      to: "Bernardo Sana",
      date: "2019-03-20",
      content: "Just following up on my previous message - let me know if you're interested!",
    },
    context: { isFirstMessageInConversation: false, isFromBernardo: false },
    expected: true,
  },
  {
    name: "Bernardo's own reply should never count as outreach",
    message: {
      conversationId: "c1",
      from: "Bernardo Sana",
      to: "Jamie Whitfield",
      date: "2019-03-15",
      content: "Thanks for reaching out! I'd love to hear more about the role.",
    },
    context: { isFirstMessageInConversation: false, isFromBernardo: true },
    expected: false,
  },
  {
    name: "ambiguous: old colleague turned recruiter, casual tone",
    message: {
      conversationId: "c4",
      from: "Sam Okafor",
      to: "Bernardo Sana",
      date: "2022-11-05",
      content:
        "Hey Bernardo, it's been a while! I actually moved into technical recruiting at my company, thought of you for a role - no pressure, just wanted to say hi and mention it.",
    },
    context: { isFirstMessageInConversation: true, isFromBernardo: false },
    expected: true,
  },
];

let passed = 0;
for (const c of cases) {
  const result = classifyMessage(c.message, c.context);
  const ok = result.isRecruiterOutreach === c.expected;
  if (ok) passed++;
  console.log(
    `${ok ? "ok  " : "FAIL"} ${c.name}\n     expected=${c.expected} got=${result.isRecruiterOutreach} confidence=${result.confidence} reason="${result.reason}"`
  );
}
console.log(`\n${passed}/${cases.length} passed`);
process.exit(passed === cases.length ? 0 : 1);
