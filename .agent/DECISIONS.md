# Decisions

## 2026-08-11 - Claude Agent SDK over LangGraph/CrewAI

LangGraph is the current market leader by adoption (most GitHub stars, most searches as of 2026) and CrewAI is the fastest to prototype with. Chose the Claude Agent SDK anyway because Bernardo's top active job lead is Anthropic itself, and this project is meant to double as portfolio evidence - "I built this using the same SDK that powers Claude Code and Cowork" is a more specific, verifiable claim in that context than "I used a popular framework." Alternative considered: build framework-agnostic and swap in LangGraph later if the job search broadens beyond Anthropic. Rejected for now - not worth the abstraction cost until there's a concrete reason to need it.

## 2026-08-11 - Split ownership: Bernardo writes the recruiter-detection logic

Bernardo asked to code parts of this project himself rather than have Claude do all of it, both for hands-on practice and because he's actually the better source of truth for some of it. `src/detectRecruiter.ts` (deciding whether a message is real recruiter outreach) was handed to him specifically because he's seen thousands of real recruiter messages over 15 years and that domain judgment is genuinely better than anything Claude would guess at. Claude owns the SDK wiring, MCP server, and project scaffolding - the parts where a wrong guess (see: the `@modelcontextprotocol/server` version mistake in codecity-mcp) costs real debugging time rather than being a matter of taste.

## 2026-08-11 - `data/` is gitignored from the start

The LinkedIn export contains real personal data about people who privately messaged Bernardo. Decided upfront, before any real data exists in the repo, rather than risk it landing in git history and needing a history rewrite later (as happened with the co-author trailer on codecity-mcp).
