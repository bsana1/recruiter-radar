// Test harness for parseMessages - no dependencies, run directly:
//   npm test
// Uses synthetic rows shaped like the real export (see .agent/DECISIONS.md
// for what a real messages.csv actually looks like) rather than real data -
// real exports never get committed.
import { parseMessagesCsv, selectReceivedMessages, parseMessageDate } from "../src/parseMessages.js";

const BERNARDO_URL = "https://www.linkedin.com/in/bernardo-sana";

const HEADER =
  '"CONVERSATION ID","CONVERSATION TITLE","FROM","SENDER PROFILE URL","TO","RECIPIENT PROFILE URLS","DATE","SUBJECT","CONTENT","FOLDER","ATTACHMENTS"';

const csv = [
  HEADER,
  // normal recruiter message, single-line content
  '"c1","Jamie Whitfield","Jamie Whitfield","https://www.linkedin.com/in/jamie-whitfield","Bernardo Sana","https://www.linkedin.com/in/bernardo-sana","2019-03-14 10:00:00 UTC","","Hi Bernardo, are you open to a Senior Engineer role at Acme?","INBOX",""',
  // multi-line content (a real quirk - most rows have this)
  '"c1","Jamie Whitfield","Jamie Whitfield","https://www.linkedin.com/in/jamie-whitfield","Bernardo Sana","https://www.linkedin.com/in/bernardo-sana","2019-03-20 10:00:00 UTC","","Just following up -\nlet me know if you are interested!","INBOX",""',
  // Bernardo's own reply - should be filtered out of received messages
  '"c1","Jamie Whitfield","Bernardo Sana","https://www.linkedin.com/in/bernardo-sana","Jamie Whitfield","https://www.linkedin.com/in/jamie-whitfield","2019-03-15 09:00:00 UTC","","Thanks, tell me more!","INBOX",""',
  // blank sender profile url - a real quirk on some rows
  '"c2","Priya Nandan","Priya Nandan","","Bernardo Sana","https://www.linkedin.com/in/bernardo-sana","2020-01-09 08:00:00 UTC","","I would like to add you to my professional network.","INBOX",""',
  // SPAM folder - should be filtered out
  '"c3","Spammer","Totally Legit Recruiter","https://www.linkedin.com/in/spammer","Bernardo Sana","https://www.linkedin.com/in/bernardo-sana","2022-05-01 00:00:00 UTC","","Click here for a free gift card","SPAM",""',
  // empty content - should be filtered out
  '"c4","Someone","Someone Else","https://www.linkedin.com/in/someone-else","Bernardo Sana","https://www.linkedin.com/in/bernardo-sana","2021-01-01 00:00:00 UTC","","","INBOX",""',
].join("\n");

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

const parsed = parseMessagesCsv(csv);
check("parses every row", parsed.length === 6);
check("maps CONTENT with embedded newline intact", parsed[1].content.includes("\n"));
check("normalizes blank SENDER PROFILE URL to null", parsed[3].senderProfileUrl === null);
check("keeps a populated SENDER PROFILE URL", parsed[0].senderProfileUrl === "https://www.linkedin.com/in/jamie-whitfield");
check("keeps empty CONTENT as empty string, not null", parsed[5].content === "");

const received = selectReceivedMessages(parsed, BERNARDO_URL);
check("drops Bernardo's own reply", !received.some((m) => m.senderProfileUrl === BERNARDO_URL));
check("drops SPAM folder rows", !received.some((m) => m.folder === "SPAM"));
check("drops empty-content rows", !received.some((m) => m.content.trim().length === 0));
check("keeps the blank-sender-url row (it's not from Bernardo)", received.some((m) => m.conversationId === "c2"));
check("received count matches expectation (6 rows - 1 self - 1 spam - 1 empty)", received.length === 3);

const date = parseMessageDate("2026-08-10 23:40:40 UTC");
check("parses the real export's date format", date.toISOString() === "2026-08-10T23:40:40.000Z");

console.log(`\n${passed}/${total} passed`);
process.exit(passed === total ? 0 : 1);
