# AI visibility records

File shapes for the [AI visibility activity](WORKFLOW.md). All files live in the promotion workspace, never in the product repository. Examples use the fictional Example Desk product.

```text
marketing/ai-visibility/
  PROMPTS.md                  current prompt set (versioned in place; see below)
  2026-11-02/
    PROBE-SHEET.md            sheet 1 the user runs by hand (at most 20 pastes)
    PROBE-SHEET-2.md          later sheets, each taking the next uncovered slots
    raw/                      the user's pasted answers, unedited
    data/                     optional analytics totals the user supplied
    REPORT.md                 the one-page summary the user reads: score, prompts, fixes
    RUN.md                    recorded results
    ACCURACY.md               fact check: wrong claims and their sources
    GAPS.md                   ranked citation gap map
```

A second run on the same date uses a suffix (`2026-11-02-2`). Run folders are never rewritten after their results are recorded; corrections go in a dated note at the end of `RUN.md`. `REPORT.md` is the exception while a run is open: it is rewritten each time a sheet's answers are recorded.

## REPORT.md

Keep this shape and order exactly; the same text is the reply in the conversation. Keep prompts in the table short (trim to about 60 characters; the full wording is in `PROMPTS.md`).

```markdown
# AI visibility report — Example Desk — 2026-11-02

**Score: 19 / 100 · rarely named** — named in 3 of 16 discovery answers (ChatGPT and Perplexity, web search on).
Competitors on the same answers: Note Harbor 69 · Desk Pilot 44 · Paper Trail 13
Accuracy: 2 of 5 claims about Example Desk correct · 1 wrong price
Change: baseline (first run)
Visits from AI assistants: 41 in October, 28 in September (owner's analytics; a minimum)

## Prompts

✓ #n = named at position n · ✗ = not named · – = not probed yet

| ID | Prompt | ChatGPT | Perplexity | Gemini | Claude | Named instead |
|---|---|---|---|---|---|---|
| Q01 | Best simple task board for a one-person startup? | ✗ | ✓ #3 | – | – | Note Harbor, Desk Pilot |
| Q02 | Good alternatives to Note Harbor? | ✗ | ✗ | – | – | Desk Pilot, Paper Trail |
| Q03 | Free kanban app that works offline? | ✓ #2 | ✗ | – | – | Note Harbor |
| Q04 | What is Example Desk? (entity) | ✓ wrong price | ✓ | – | – | — |

## Wrong facts

| Claim | Truth | Came from | Fix |
|---|---|---|---|
| "costs $12 a month" (3 answers) | $9 a month | Our old launch post: https://example-desk.example/blog/launch | Update the post (T-031) |
| "has no offline mode" (1 answer) | Offline since v2 | Competitor comparison: https://example.org/note-harbor-vs-example-desk | Correction request draft (T-032) |

## Top sources cited instead

| Source | Class | Cited for | Names | Play |
|---|---|---|---|---|
| https://example.org/best-task-boards | Editorial roundup | Q01, Q03 | Note Harbor, Desk Pilot | Inclusion pitch |
| https://www.reddit.com/r/example/comments/... | Community | Q02 | Note Harbor | Disclosed reply |

## Recommendations

1. **Fix the $12 price on the launch post** — 3 answers repeat it and it is the page they cite. T-031.
2. **Pitch example.org's "best task boards" roundup** with the offline-mode angle — cited in 4 of 16 answers, names both main competitors. T-033.
3. **Reply as the maker in the r/example alternatives thread** — the only source ChatGPT cited for Q02. Not queued (task limit).
4. **Ask example.org to correct "no offline mode"** — draft ready, unsent. T-032.

Re-measure on or after 2026-11-30 (T-034), same prompts and engines.

Limits: Gemini, Claude and memory mode not probed yet; one run per prompt, so each ✓ or ✗ is one sample.
```

Before answers arrive, keep the title, replace the headline with "No score yet", say what is done and what the user does next, and include any wrong facts or site problems already found; leave out the empty sections.

## PROMPTS.md

Each version is a section. Add a new version above the old ones; never edit a version a run has used.

```markdown
# AI visibility prompt set — Example Desk

## Version 1 — approved 2026-11-02

Engines: ChatGPT, Perplexity, Gemini, Claude
Tracked brands: Note Harbor, Desk Pilot, Paper Trail
Approved by the user in conversation on 2026-11-02.

| ID | Priority | Intent | Persona | Prompt |
|---|---|---|---|---|
| Q01 | P1 | Category | Solo founder | What's the best simple task board for a one-person startup? |
| Q02 | P1 | Alternative | Small team lead | What are good alternatives to Note Harbor? |
| Q03 | P2 | Constraint | Student | Is there a free kanban app that works offline? |
| Q04 | P1 | Entity | Any | What is Example Desk? |
```

## PROBE-SHEET.md

```markdown
# Probe sheet — Example Desk — 2026-11-02

Prompt set version 1. Sheet 1 of the baseline. Total pastes: 18 (default maximum 20).

How to run each one:
- Use a logged-out or temporary chat.
- Retrieval = web search on. Memory = web search off (skip where it can't be turned off).
- Paste the full answer and its sources/cited links, labeled like `Q01 · ChatGPT · retrieval`.

## ChatGPT (9)
- [ ] Q01 · retrieval — What's the best simple task board for a one-person startup?
...

## Perplexity (9)
- [ ] Q01 · retrieval — What's the best simple task board for a one-person startup?
...
```

Later sheets reuse the same shape (`PROBE-SHEET-2.md`, `PROBE-SHEET-3.md`, ...), each taking the next uncovered slots. With the `browser` adapter the agent works through the same sheet itself and ticks each slot, or marks it `blocked`.

## RUN.md

```markdown
# AI visibility run — Example Desk — 2026-11-02

Prompt set version 1. Adapters: manual, session-search.
Probing choice: paste (asked 2026-11-02; the owner chose paste). For `browser`, quote the owner's words and date, e.g. "browser, terms risk accepted: 'go ahead, automate it' (2026-11-02)", and note logged out, temporary chat or signed in per engine.
Coverage: sheet 1 complete (18 of 18 pastes).

| Slot | Done | Remaining |
|---|---|---|
| P1 retrieval · ChatGPT | 9 of 9 | — |
| P1 retrieval · Perplexity | 9 of 9 | — |
| P1 retrieval · Gemini, Claude | — | next sheet |
| P1 memory · ChatGPT, Claude | — | later |
| P2 retrieval · ChatGPT | — | later |

## Results

| Prompt | Engine | Mode | Run | Adapter | Model | Named (in order) | Us? | Position | Accurate? | Cited URLs | Fan-out |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Q01 | ChatGPT | retrieval | 1 | manual | shown model name | Note Harbor, Desk Pilot | no | — | — | https://example.org/best-task-boards | — |

## Mention rates

| Prompt | Engine | Mode | Example Desk | Note Harbor | Desk Pilot |
|---|---|---|---|---|---|
| Q01 | ChatGPT | retrieval | 0 of 2 | 2 of 2 | 1 of 2 |

## Score

Discovery answers (entity prompts excluded): 16 · ChatGPT and Perplexity, retrieval.
Example Desk 3 of 16 = 19 · Note Harbor 11 of 16 = 69 · Desk Pilot 7 of 16 = 44 · Paper Trail 2 of 16 = 13

## Retrieval candidates (session-search)

| Query | Source | Top results (class) | Us? | Competitors |
|---|---|---|---|---|
| best simple task board solo founder | Bing | https://example.org/best-task-boards (editorial) ... | no | Note Harbor |

## Site readiness

robots.txt: search bots allowed / blocked ...; training crawlers ...; server-rendered content ...; sitemap ...; Bing `site:` ...

## Facts

See ACCURACY.md: <N> claims checked, <N> wrong.

## Limits

Small samples, engines or modes not covered, blocked tools.
```

## ACCURACY.md

```markdown
# Fact check — Example Desk — 2026-11-02

Truth checked against https://example-desk.example on 2026-11-02.

| # | Claim (quoted) | Prompt · engine · mode · run | Label | Truth (page) | Source of the wrong version | Answers repeating it |
|---|---|---|---|---|---|---|
| 1 | "Example Desk costs $12 a month" | Q05 · ChatGPT · retrieval · 1 | outdated | $9 a month (https://example-desk.example/pricing) | Own page: https://example-desk.example/blog/launch, "just $12 a month" | 3 |
| 2 | "has no offline mode" | Q03 · Perplexity · retrieval · 1 | false | Offline mode since v2 (https://example-desk.example/docs/offline) | Cited: https://example.org/note-harbor-vs-example-desk | 1 |
| 3 | "free for teams up to 5" | Q04 · Gemini · retrieval · 1 | unverifiable | The site does not state a team limit | source not found | 1 |

Not ours: claims that belonged to another brand in the same sentence (prompt, quote, brand).
Name collisions: answers that described a different company (prompt, engine, which company).
```

Wrong claims with a source are correction targets: own pages go in the `product` proposal, controlled profiles become `directory` tasks, third-party pages get an unsent correction request.

## GAPS.md

```markdown
# Citation gap map — Example Desk — 2026-11-02

| Rank | URL | Class | Cited for | Engines | Competitors named | Feasibility | Play | Task |
|---|---|---|---|---|---|---|---|---|
| 1 | https://example.org/best-task-boards | Editorial roundup | Q01, Q03 | ChatGPT, Perplexity | Note Harbor, Desk Pilot | Medium: author accepts suggestions | Inclusion pitch | T-031 |
| 2 | https://www.reddit.com/r/example/comments/... | Community | Q02 | ChatGPT | Note Harbor | High | Disclosed reply | not queued |

Not queued yet: reasons per row (budget, skipped, waiting on a fact).

## Likely read, not cited

Pages that rank for the same searches and name a competitor but not Example Desk. Inferred from search results; no recorded answer cited them.

| Rank | URL | Class | Ranks for (source, position) | Competitors named | Feasibility | Play | Task |
|---|---|---|---|---|---|---|---|
| 1 | https://example.com/kanban-tools-for-founders | Editorial roundup | "best task board solo founder" (Bing #3), "simple kanban app" (Bing #6) | Desk Pilot | Medium: updated this year, author listed | Inclusion pitch | not queued |
```
