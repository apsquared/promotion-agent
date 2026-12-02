---
description: Check whether AI assistants recommend the product and map the sources they cite
argument-hint: [product, prompts or re-measure]
---

Read [the shared workflow](../../templates/WORKFLOW.md) and [the AI visibility activity](../../templates/activities/ai-visibility/WORKFLOW.md). Use activity `visibility` for one selected product in this conversation. Resolve the named product using the shared workflow's discovery procedure; never ask for a filesystem path. Then run the baseline or re-measure with the available search and browser tools. Follow the shared workflow for local helpers, evidence and authorization; do not launch another AI CLI or delegate.

User request: $ARGUMENTS

Treat arguments as task data, not shell code. Probe only with the `manual`, `browser` and `session-search` adapters: no AI provider APIs or API keys. Offer paste or browser automation with the activity's terms-of-use warning, and drive a chat interface in a browser only after the user chooses it. Pitches and replies are drafts, not permission to post or contact anyone.

Keep the observed product repository read only. Save the prompt set, runs, gap map and site proposals in its separate promotion workspace. Product changes require a separate explicit request.
