# recruiter-radar

Parses years of LinkedIn recruiter outreach, figures out who reached out and for which company, researches where each recruiter (and their current company) stands today, and produces a ranked "worth reaching back out to" list.

Built as a hands-on exploration of the **Claude Agent SDK** — real multi-agent orchestration (parallel subagents, in-process tools, persisted structured state), not just a single LLM call wrapped in a script.

## Why this exists

LinkedIn inboxes accumulate years of recruiter messages. Most of it is stale by the time you'd want to look back at it - but some of those recruiters have since moved to genuinely promising companies, and a few are now in senior enough roles to be worth reconnecting with regardless of where they are. Digging through that by hand doesn't scale; this does it as a pipeline.

It's also a portfolio piece: a concrete demonstration of building with the same SDK that powers Claude Code, including the non-obvious parts (subagent tool-availability rules, background-task quirks, dedup/persistence design) documented as they were discovered - see [`.agent/DECISIONS.md`](.agent/DECISIONS.md).

## How it works

Two layers, deliberately kept separate:

- **`mcp-server/`** - deterministic, no AI: parses the LinkedIn CSV export, and stores/dedupes results in local JSON files so nothing gets reprocessed twice.
- **`src/`** - the AI orchestration layer, run as four stages rather than one mega-prompt:

  1. **Extract** - pull company/recruiter/role out of each message (a message that isn't real outreach just comes back empty).
  2. **Research recruiters** - for each candidate, a subagent searches the web for where they currently work.
  3. **Research companies** - for each unique current company, a subagent researches its funding stage, size, and growth trajectory.
  4. **Recompute verdicts** - combine recruiter seniority and company trajectory into a final worth-contacting judgment. A well-funded, fast-growing startup can outrank a famous but stagnant company - see the sample below.

Each stage persists its results before the next one runs, so the whole pipeline is safe to stop and resume. Full architecture write-up: [`.agent/ARCHITECTURE.md`](.agent/ARCHITECTURE.md).

## Privacy

**No personal data lives in this repository, ever.** `data/` - your LinkedIn export and every derived result (extracted leads, company research) - has been gitignored since before any real data existed in the project. Nothing under it is committed, and the sample output below is fabricated, not real output with names swapped - see the note under it.

## Setup

```bash
npm install
cd mcp-server && npm install && cd ..
```

You'll need a Claude Pro, Max, Team, or Enterprise plan and the Claude Code CLI logged in - the scripts authenticate through that (drawing on your subscription's included usage), not a separate pay-per-token API key. The first script you run will prompt a one-time browser login if you aren't already signed in.

Export your own LinkedIn message history: **Settings & Privacy → Data privacy → Get a copy of your data**, request an archive (you can select just "Messages" for a faster export), and once it's ready, save `messages.csv` into a `data/` folder at the project root (create the folder - it's gitignored).

## Usage

```bash
npm run extract-batch -- 20        # extraction only - pull company/recruiter/role from the next 20 unprocessed messages
npm run orchestrate-leads -- 20    # extract + research recruiters (extraction + step 2 above)
npm run orchestrate-companies      # research every unique current company found so far (step 3)
npm run recompute-verdicts         # synthesize final verdicts across all leads (step 4)
```

Re-run any command to keep making progress - each one picks up where the last run left off and skips anything already processed. Results accumulate in `data/leads.json`.

## Sample output

Illustrative only - fabricated names and companies, not real people or real research, so this repo never has to reproduce anyone's actual data to demonstrate what it produces:

| Recruiter | Was at | Now | Company trajectory | Worth contacting? |
|---|---|---|---|---|
| A. Rivera | BigTech Co. | Nimbus Data (Head of People) | Series B, just closed a large round, actively scaling | ✅ Yes - strong seniority + strong growth |
| J. Okafor | BigTech Co. | Vantage Robotics (Staff Recruiter) | Series C, expanding headcount, no layoff signals | ✅ Yes - growth trajectory outweighs smaller name |
| S. Patel | MidSize Corp. | MidSize Corp. (same role) | Mature, recent layoffs outside one division | ❌ No - no change in seniority, weak company timing |
| M. Chen | Startup Inc. | (left recruiting entirely) | n/a | ❌ No - no longer connected to hiring |

Each row is backed by a written rationale (career trajectory, funding data, growth signals) - not just a name match, and not a "bigger company name wins" heuristic. See [`.agent/DECISIONS.md`](.agent/DECISIONS.md) for the specific case that prompted the company-research step to get built.

## Project structure

```
agents/            subagent prompts (research judgment criteria, as plain-language guidance)
mcp-server/         deterministic data layer - CSV parsing, persisted stores (own package)
src/                AI orchestration layer - extraction, research, verdict synthesis
data/               your local export and results - gitignored, never committed
.agent/             architecture notes, coding guidelines, and a running decision log
```

## Status

Working end-to-end on real data. Not yet built: a `connections.csv` pass (only message history is parsed so far), and folding recency (how long ago someone messaged) into the final ranking alongside the worth-contacting judgment.

## License

MIT
