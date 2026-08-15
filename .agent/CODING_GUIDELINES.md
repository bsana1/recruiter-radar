# Coding Guidelines

Inherits the same philosophy as codecity-mcp: minimal runtime dependencies where reasonable, heuristics labeled as heuristics in comments (not just in docs), `import type` for anything type-only, and `.js` extensions in relative imports even though the files on disk are `.ts` (required for Node16 module resolution - don't "fix" these).

## Real data never gets committed

`data/` is gitignored. Bernardo's LinkedIn export contains real names and contact info for people who reached out to him privately - none of that belongs in a public repo, even a personal one. Sample/synthetic test data (like the cases in test/detectRecruiter.test.ts) is fine to commit; anything pulled from the real export is not.

## Where judgment lives vs where code lives

If a decision requires reading a company's news and forming an opinion about whether it's healthy, that's the agent's job (via the skill/subagent), not a scoring formula pretending to be objective. If a decision is arithmetic on data that's already been gathered (recency, a hiring-signal flag, a health score someone already assigned), that belongs in the MCP server as plain testable code. Don't blur the two - a formula that secretly encodes a subjective judgment as if it were math is worse than either an honest heuristic or an honest "ask the model" call.

## Testing approach

Each piece of core logic gets a dependency-free test runnable directly (`npm test` in `mcp-server/`, and more will follow the same pattern as the project grows) - same pattern as codecity-mcp's `test/smoke.ts`. Prefer real or realistic example cases over abstract ones, especially for anything involving human judgment (recruiter detection, company health assessment) - Bernardo's actual experience receiving these messages is better test data than anything invented.

## Don't swallow exceptions

A `catch` block that silently falls back to a default (e.g. `extractContact` falling back to empty results when the model's output isn't valid JSON) must still log the error - at minimum `console.error` with enough context to identify what failed (which conversation). A caught-and-ignored exception looks identical to "everything's fine, nothing to extract" from the caller's side, which makes real failures (a malformed prompt, a model regression, a broken parse) indistinguishable from expected empty results - exactly the kind of silent failure that's expensive to debug later. Where a tool call replaces manual JSON parsing (e.g. `record_lead`, validated by its zod schema), this doesn't apply the same way - a schema mismatch surfaces as a tool error the agent sees directly, not a silent catch.
