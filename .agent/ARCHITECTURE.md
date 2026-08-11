# Architecture

recruiter-radar parses years of LinkedIn recruiter outreach, figures out which companies contacted Bernardo, researches whether those companies are still worth reaching back out to, and produces a ranked list. It's built as a Claude Agent SDK orchestrator sitting on top of an MCP server, deliberately mirroring the split used in codecity-mcp: deterministic, testable code handles data; the agent's judgment handles anything genuinely fuzzy.

## The two layers

**mcp-server/** - the hands. Deterministic tools with no AI involved: parse `messages.csv`/`connections.csv` into structured records, aggregate contacts by company (with name normalization), record research findings once they come in, and compute the final ranking from recency + health + hiring signals. Every one of these is a pure function you could unit test with fake data - same standard as codecity-mcp.

**Agent SDK orchestrator (top-level src/)** - the brain. Given one goal ("process this batch and rank the companies"), it decides the sequence itself: pull parsed contacts from the MCP server, for each unique company decide whether it needs research, actually go research it (web search + judgment - the part that can't be a deterministic function), then hand findings back to the MCP server to record and score.

## Supporting pieces

- **skills/company-research/** - an Agent Skill with the actual judgment criteria for "is this company still healthy/hiring" - the kind of nuanced instruction that's better written as guidance for a model than hardcoded as a scoring formula.
- **agents/** - a specialized subagent definition for researching one company at a time, so many companies can be researched in parallel instead of sequentially.
- **src/detectRecruiter.ts** - classifies whether a given message is actually recruiter outreach (versus personal messages, bare connection notes, etc.) before it ever reaches the company-aggregation step. This is Bernardo's piece - see DECISIONS.md.

## Why the Agent SDK specifically

Chosen over LangGraph/CrewAI (the broader market leaders) because the target isn't "impress any AI company" but specifically Anthropic, where this project doubles as portfolio evidence of fluency with Anthropic's own tooling - and because it lets the MCP server from codecity-mcp and this project's MCP server plug into the exact same client architecture, rather than being two unrelated one-off tools.
