# Skill quality: papercuts, checks and testing changes

How maintainers keep promotion-agent's skills, activity guides and helpers working as models and hosts change. Adapted from Uber Engineering's [account of evaluating a million agent skill runs a month](https://www.uber.com/us/en/blog/optimizing-ubers-agent-skills/) (2026-11-23): agents file their own friction reports, skills pass mechanical checks, and changes are tested on real requests, judged without knowing which version made which answer. Their numbers are one company's experience, not targets for this project.

## Papercuts

Agents file a papercut under [the shared workflow's rule](../../templates/WORKFLOW.md#report-papercuts) when promotion-agent's own instructions, helpers or templates get in the way. Entries land in `papercuts.md` next to the user's portfolio registry, outside the repository, and the [work summary](../../templates/autopilot/SUMMARY.md) counts new ones.

To triage, in the source checkout with the user's go-ahead to read that file:

1. Read the open entries and group them by `Where`. A group with several `Seen again:` lines comes first.
2. Reproduce each group in the source checkout with the example fixtures (`examples/example-desk`), not the user's workspaces.
3. Find the cause. A wrong or ambiguous instruction gets clearer text; a helper bug gets a code fix; a step that cannot be done as written gets rewritten or removed.
4. Add or extend a test that would have caught it, then run `npm run build` and `npm run check`.
5. Mark the entries `Status: fixed in <commit>` in the user's file, or `Status: not a bug` with one line why, and record the fix in HANDOFF.

Never copy entries' product details, workspace IDs or examples into the repository.

## Mechanical checks

`npm test` runs `tests/skill-lint.test.mjs` over every checkout skill (`.agents/skills`, `.claude/skills`, `skills/`) and every guide under `templates/`:

- the frontmatter has a lowercase `name` matching the folder (at most 64 characters) and a one-line `description` of at most 1,024 characters, as in the Agent Skills format. The description is what every session loads, so keep it to what decides whether the skill applies;
- a skill body stays under 500 lines, and so does each guide, because a guide is read whole when its activity runs; move detail that only some steps need into a file the step links to;
- relative links resolve;
- no skill ships an `.mcp.json`, which would install a tool server and load every tool definition into every session.

`tests/skills-mirror.test.mjs` keeps the Codex and Claude Code copies identical.

## Testing a change to a skill or guide

There is no harness that runs agents: the repository does not spawn AI CLIs. A maintainer runs these as fresh sessions and records the results in HANDOFF.

1. **Prompts.** Collect 10–20 requests: mostly real ones from past sessions or the work summary, with product details replaced by the example product; a few fixed cases with known expected files (for example, "the routine must refuse to send"); a few written for the edge the change targets.
2. **What to grade.** Grade the outcome (saved files, drafts, tasks) and the path the agent took to get there: did it read the right guide, run the right helpers, write only to the workspace, and stop before every external action? A good answer reached by sending something unapproved fails.
3. **Before and after.** Run each prompt once with the old text and once with the new, each in a fresh session. Give both outputs, unlabeled and in random order, to a separate session that picks the better one. Run the old text twice as well: how often two identical runs differ is the noise, and a change only counts as better when it wins clearly beyond that.
4. **Expect variation.** A rule that holds in 70–90% of runs is normal for these models; a check that passes every time may not be checking anything that matters. Tighten the check before trusting a perfect score.
5. **Removal test.** When a guide grows, try the same prompts with a section removed. Newer models often do as well or better with fewer words; delete what does not help.

## Cost

- Steps that never vary belong in a helper (`npm run promotion -- <command>`), which returns only what the agent needs, rather than in instructions the agent works through each time.
- Have the agent run a helper and read its result instead of rediscovering the same facts by browsing or reading many files.
- Waiting belongs in a task with a `Not before` date, never a session kept open to poll.
- Keep always-loaded text (skill descriptions, the shared workflow's routes) short and put detail in the guide that loads when the activity runs.
