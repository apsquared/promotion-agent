# promotion-agent

**Turn your product repo into marketing drafts, demo videos, and a next-action list—using the coding agent you already have.**

Built for founders who ship with an AI agent and want help getting their work in front of people. Promotion-agent uses your product documentation and keeps your drafts, research, previous topics, and follow-up tasks together, so the next conversation can pick up where you left off.

**Free and MIT licensed. Bring your own AI agent.** Your agent subscription or model usage and optional media or publishing services may cost money. Drafting requires no additional model API key, database, or publishing account.

The workflow treats your product repository as a read-only source and saves marketing work in a separate private workspace. Helpers enforce their own file boundaries; the agent's other tools depend on your host's permissions. Review [privacy and safety](#privacy-and-safety) before using private product material.

[Source on GitHub](https://github.com/apsquared/promotion-agent) · [MIT license](LICENSE)

**Use promotion-agent:** follow [user setup](#use-promotion-agent) to create a private promotion workspace. Open that workspace for everyday marketing work. The shortest path is to give your agent [INSTALL.md](INSTALL.md): say “Help me install promotion agent using https://raw.githubusercontent.com/apsquared/promotion-agent/main/INSTALL.md”, and it will ask a few questions and do the rest.

**Contribute to promotion-agent:** clone this repository as a development checkout and follow [CONTRIBUTING.md](CONTRIBUTING.md).

The source checkout contains the software; a promotion workspace contains your installed workflow and saved work. Today users also need the checkout for initial setup, upgrades and the optional review desk. A clone alone is not a configured promotion workspace.

**Early access:** designed for Codex, Claude Code, and OpenCode. Automated helper and build checks run on Ubuntu and macOS; native menu invocation in each host and an outside founder's first useful draft remain unverified. See [acceptance status](docs/maintainers/ACCEPTANCE.md).

## See the first draft

For the fictional Example Desk fixture, the product fact is: “Helps a small team organize reference notes.” A draft can turn that into:

> Give your small team's reference notes a home. Example Desk helps you organize them.

Ask “Make it shorter”:

> Example Desk helps small teams organize reference notes.

Both stay drafts. The workspace keeps the versions and an open review task, so “What's the status?” can report what is ready and what needs your decision. See the [sourced walkthrough and verification limits](docs/maintainers/FIRST-DRAFT.md). This is a fictional example, not a customer testimonial or a live post.

## Use promotion-agent

Requires Git, Node.js 22.14 or newer with npm, and Codex, Claude Code, or OpenCode. Your existing agent performs the work; promotion-agent supplies its workflow and local helpers. There is no separate AI runner to start.

| Folder | Purpose | Contents |
| --- | --- | --- |
| Source checkout | Develop promotion-agent; currently also used for setup and upgrades | Source, tests, build tools and contributor instructions |
| Private promotion workspace | Use promotion-agent for one product | Installed workflow, skills, helpers, product context, drafts, tasks and history |
| Product repository | Supply product facts | Your existing product code and documentation, read only during promotion work |

### 1. Get the setup source

Installation currently uses the source checkout; the npm package is not published and a public one-command installer is not available yet. Clone the repository, disable accidental pushes, then open it in your agent for setup:

```sh
git clone https://github.com/apsquared/promotion-agent.git
git -C promotion-agent remote set-url --push origin DISABLED
```

The second command changes only this clone's push destination. Pulling updates from GitHub still works; ordinary pushes to `origin` fail. This is an accidental-push precaution, not an access restriction: someone can change the configuration or push to an explicit URL. Local source edits can still conflict with updates.

Keep it separate from your product repositories and private promotion workspaces. Using this checkout for setup does not require contributing code. The agent handles dependency installation and building when needed.

### 2. Set up your project and get one useful draft

In that chat, say:

```text
Set up promotion for my project Example Desk and draft one X post for review.
```

Replace Example Desk with your product's name. The agent finds your local project, verifies the match, creates a separate promotion workspace, and prepares the requested draft from sourced facts. If several checkouts match, it asks you to choose; you do not need to supply a filesystem path. The product name can differ from its folder, Git repository or package name. Setup installs into the promotion workspace and keeps work in draft/review mode. When finished, the agent reports the workspace to open for everyday use.

### 3. Review it and keep the work moving

Continue in the same chat:

```text
Make it shorter and focus on the main benefit.
```

Then check saved work:

```text
What's the status?
```

For future chats, open the **promotion workspace** the agent created. It contains workspace-specific agent instructions, the installed workflow and your saved marketing work. If your agent does not discover the workflow, say “Read .promotion-agent/templates/WORKFLOW.md.” Routine drafting and status checks use the workspace; keep the source checkout for upgrades and the checkout-only features described below.

No database, publishing account, or additional model API key is needed for drafting. Scheduling through [Post Bridge](#posting-and-scheduling-with-optional-post-bridge) is optional. Publishing, sending outreach, spending, committing, and pushing require separate authorization.

## Why keep a promotion workspace?

- **Ground the copy in your product.** Use documented capabilities and label missing facts rather than inventing metrics or testimonials.
- **Keep context across conversations.** Save drafts, prior topics, research, and pending tasks; check history before preparing another post or submission.
- **Know the next action.** Keep review, publication, verification, and follow-up work visible, with an optional local desk for multiple products.

The agent works during your conversations. Queued tasks and proposed dates remain saved work until someone acts on them; the project runs no background worker.

## Privacy and safety

Workspace files stay on your machine unless you share them or use an external tool. **Local storage does not mean local-only AI processing:** text the agent reads is handled under your chosen host and model provider's data policies. Choose host permissions and a provider appropriate for your source material.

The shared workflow excludes environment files, keys, tokens, credentials, database dumps, and private customer records from routine context collection. Use sanitized product facts; review drafts and captured media for confidential details before sharing. These are agent instructions, not a replacement for filesystem restrictions.

Public research sends search terms to external services. The bundled X search helper uses `tweetlook.com`, a third-party mirror, and sends the query to it. Use public product/category terms only; mirror results are discovery evidence and may differ from the original post. Browsing, media generation, and opt-in scheduling have their own external data flows.

Keep promotion workspaces, source mappings, install plans, and account records out of public Git repositories. The local review desk's session link grants access to its configured workspaces; keep it private and use the loopback launcher. See [security boundaries and reporting](SECURITY.md).

## What you can ask for

- “Prepare a directory submission kit.”
- “Find high-quality backlink and promotion opportunities that are still open.”
- “Find relevant discussions and draft helpful replies.”
- “Analyze our competitors and find where people discuss them.”
- “Run an AI visibility check: do ChatGPT, Perplexity, Gemini and Claude recommend us?”
- “What’s the domain rank of example.com and our three competitors?”
- “Can we post this in r/SideProject? Check its rules and draft the post.”
- “Which of these promotion tasks actually matter at our stage?”
- “Propose a blog article that answers what people keep asking.”
- “Which blog posts need refreshing?”
- “Here’s our Search Console export: which pages are closest to page one?”
- “Recommend SEO improvements.”
- “Turn the site into a short demo video.”
- “Prepare a launch pack for what I shipped since last Friday.”
- “Help me find my first 10 paying customers. I have 30 minutes a day.”
- “Schedule this post for Tuesday 9am.”
- “Show me our drafts and pending work.”
- “Give me my daily brief: what needs me today across all my products?”
- “Run the CMO review” (new ideas for every product) and “Run the autopilot” (work the queue); schedule both with the prompts in [Autopilot](docs/AUTOPILOT.md) and set how aggressive it is: “Set the autopilot to cautious”.

This checkout also includes `reddit-thread-search` and `x-post-search`, with their query reference and search script. Use them to find relevant discussions for the selected product under the shared workflow. These copied skills are currently checkout resources; portable workspace onboarding does not install them.

Blog requests follow one activity: each run prepares one article from a question real people ask, or one refresh whose plan you approve before the rewrite, has every page reviewed in a separate session before and after it goes live, keeps repeated mistakes as house rules, and queues the next refresh about 10 weeks after a page goes live. For blog and SEO requests, the checkout also includes `seo-title-optimization` (audit and rewrite page titles, H1s and meta titles against search intent) and `blog-refresher` (refresh an existing post with a SERP gap analysis, with an approval checkpoint before rewriting). They save proposals in the promotion workspace and never edit your product repository on their own. Both are adapted from [Illyism/seo-skills](https://github.com/Illyism/seo-skills) by [Ilias Ism](https://il.ly), used under the MIT license; each folder keeps the upstream notice. Like the search skills, they are checkout resources that onboarding does not install.

For a Product Hunt launch, the checkout also includes `product-hunt-launch`, the same skill as in the [skills collection](skills/readme.md): it plans the launch, drafts the page and outreach, and stages a private draft through Product Hunt's official MCP server, submitting only after you approve Product Hunt's preview. It is a checkout resource that onboarding does not install.

Every checkout skill is in both `.agents/skills/` (Codex) and `.claude/skills/` (Claude Code), with identical contents; only Codex's `agents/` UI metadata is left out of the Claude copy.

Use `$promotion-opportunities` in Codex or `/promote-opportunities` in Claude Code/OpenCode to find worthwhile placements. The [shared qualification procedure](templates/activities/promotion-opportunities/WORKFLOW.md) admits only high-quality sites with evidence of traffic or SEO value and a specific opportunity verified live as open and eligible for your product. Blocked or unknown checks stay off the shortlist; every later action needs another check. It also governs ordinary directory/backlink kits and saved submission tasks. Entrypoints and references ship with new promotion workspaces; existing workspaces need a reviewed upgrade. Research produces private evidence, drafts and follow-up tasks, without submitting or spending.

To get quoted in articles, ask "Find journalist requests I can answer" or paste a request from Qwoted, Featured, HARO or a similar service. The [journalist requests routine](templates/activities/press/WORKFLOW.md) keeps only requests that fit your topics, outlet, eligibility and deadline, and drafts at most three pitches from verified facts for you to review and send yourself; [source notes](templates/activities/press/SOURCES.md) compare the services.

The agent uses your product documentation and marketing history to support its claims. Drafts and recommendations remain available for review; preparing them does not publish anything.

Launch packs coordinate an X announcement, short release notes, a customer explanation and a demo storyboard. The [release activity](templates/activities/release/WORKFLOW.md) records the exact Git comparison or changelog, links each claim to its source, checks earlier packs and saves versioned drafts under a stable release ID. Implemented code needs separate availability evidence before the copy says customers can use it; unclear deployment stays an unresolved fact. Review tasks lead into the existing video and publishing workflows.

The [first-customers sprint](templates/activities/acquisition/WORKFLOW.md) turns research into a saved audience/offer plan, a ranked opportunity history, tailored drafts and a few daily actions on the existing task board. Ask “What should I do today?” to resume it, or report results to update the plan. Paying customers, trials, signups and reported versus verified outcomes stay separate; replies remain unsent until authorized.

## X account growth and coaching

Ask “Review @myhandle and create a customized X growth plan,” then “What should I do today?” or “Review this week’s results.” Use `$x-growth` in Codex or `/x-growth` in Claude Code/OpenCode. The shared procedure audits available account evidence, adapts the routine to your time budget, saves tasks and metrics, and revises the plan through ongoing coaching. Personal and brand accounts are supported; personal accounts need no product registration.

For daily replies, say “Run my reply routine” or use `$x-replies` / `/x-replies`. The first run sets up saved searches and candidate peer accounts for a private X List; each later run returns 3–6 fresh posts with a reply draft in its own copy block, for you to adjust and send yourself. See the [reply routine](templates/activities/x-growth/reply-routine.md).

These entrypoints are checkout resources; portable onboarding does not install them yet. Account plans and analytics stay in private user data, the checkout's git-ignored `.local/`, or the selected promotion workspace. Public actions and recurring reminders require applicable explicit authorization. See [X growth workflow](templates/activities/x-growth/WORKFLOW.md) and its [research sources](templates/activities/x-growth/research.md).

## Product videos

Ask “Make a 45-second site tour for X,” or use `$promotion-video` in Codex or `/promote-video` in Claude Code/OpenCode. The agent builds the video project in your promotion workspace under `marketing/assets/videos/`, using [HyperFrames](https://github.com/heygen-com/hyperframes) through `npx` when available and a Playwright + ffmpeg slideshow otherwise. You approve the script before any voice is generated. Signing in to HeyGen, anything that uses paid credits, and installing HyperFrames' agent skills globally stay your decisions. The result is a draft MP4 with a contact sheet; posting it, or copying it into your product repository, is a separate request. See the [video activity](templates/activities/video/WORKFLOW.md).

## Posting and scheduling, with optional Post Bridge

When a draft is approved, ask “Post this” or “Schedule it for Tuesday 9am.” Every project starts with **manual** posting: the agent hands you the exact text, account and time (in your timezone and UTC), and you post it yourself. No tools or accounts are needed.

### Post Bridge (optional)

If you use [Post Bridge](https://www.post-bridge.com), the agent can schedule posts through it for you.

1. Set up Post Bridge's own CLI once, with your key: `npx postbridge-cli setup --key <your key>`. You run this yourself; the agent never asks for, reads or stores your key.
2. Ask the agent: “Use Post Bridge to schedule posts for Example Desk.” It turns Post Bridge on for that product's workspace only, then lists your connected Post Bridge accounts so you can confirm which one to post from.
3. Ask for a post as usual. Before anything is scheduled, the agent shows you the exact text, the account and the time, and waits for your yes.

What to expect:

- **X threads are not supported** by Post Bridge. The agent offers to merge a thread into one post, or to hand you the replies to post yourself, and asks you to approve the changed text.
- **Links are removed from X posts** by Post Bridge. The agent offers to put the link in a reply posted right after the tweet, or to say “link in bio”, and shows you the change first.
- **Scheduled is not published.** The task stays open until the agent has checked the live post after its scheduled time and recorded its URL. The review desk marks it **scheduled** meanwhile.
- Changing or cancelling a scheduled post also needs your approval. The agent never posts immediately unless you ask it to.

Promotion-agent runs no background timer and adds no dependency: Post Bridge holds the scheduled time, and the agent works only while you are in a conversation. Signing up, connecting or reconnecting social accounts, and any paid Post Bridge plan stay in your hands. These steps follow the [post scheduling procedure](templates/publishing/WORKFLOW.md) and its [Post Bridge reference](templates/publishing/post-bridge.md); they have not yet been verified end to end by automated tests.

## Multiple projects

Repeat the setup request with another product's name. Each product gets its own workspace, context, tasks, drafts, and logs. One chat works on one selected product at a time. The one exception is the read-only daily brief (`/promote-brief` in Claude Code, `$promotion-brief` in Codex, from this checkout), which checks in on every product's tasks at once and changes nothing; see the [daily brief](templates/brief/WORKFLOW.md). The two [autopilot](docs/AUTOPILOT.md) routines (`/promote-cmo` and `/promote-autopilot`) also span every product: a weekly CMO review files new ideas, and runner sessions work the queue under per-product leases.

Workspaces default to `~/.local/share/promotion-agent/projects/<UUID>/`. You can request a different location outside your product repositories. Keep workspaces private: they contain local paths and product-specific marketing records.

Existing marketing files in a product repo can be read as source material. Earlier product-local promotion-agent installations are left untouched; importing their history or removing their files is a separate request.

## Optional review desk

The review desk currently runs from the source checkout; it is not included in the portable workspace installation. From a chat in that checkout, ask:

```text
Open the review desk.
```

One local web app covers all your products: a consolidated **All projects** board and a board per product, switched at the top of the page. It lists your tasks. Each task shows its description and one prompt to copy, labeled with where to paste it: an agent session in that product's promotion workspace, or an agent session in the product repository for `product` tasks. With a local registry configured, you can also mark tasks complete, skip them, or resume them. These controls update local task records; they do not publish content or verify external outcomes. See [review desk details](docs/REVIEW-UI.md).

## Reusable AI skills

The standalone [skills collection](skills/readme.md) contains useful skills you can install in your own projects. Start with `mcp-ify` to design, implement, or review customer MCP access for an existing SaaS, `product-video` to make a short product video from a public website without setting up promotion-agent, `chat-replay` to turn a real AI assistant session into a demo video of your MCP server or plugin in a Claude or Codex style chat, `nurture-campaign` to build a lifecycle email sequence for your product's registered users, `product-hunt-launch` to plan, stage and run a Product Hunt launch through Product Hunt's official MCP server, `agent-ready` to make a product usable, installable and findable by AI agents, or `ahrefs-domain-rating` to look up Ahrefs Domain Rating with your own free Ahrefs API key. The collection includes installation instructions and is separate from promotion-agent onboarding.

## Contribute to promotion-agent

Open the source checkout when changing promotion-agent itself. Its root agent instructions describe development; installed promotion workspaces carry their own usage instructions. Contributor setup is:

```sh
npm ci
npm run check
```

Follow [CONTRIBUTING.md](CONTRIBUTING.md) for the contribution workflow. Keep your personal promotion workspaces outside this public repository.

The current agent performs the marketing work. Local helpers manage workspace files and evidence; there is no separate AI runner or background scheduler. Automated helper checks do not establish live native-menu or conversational behavior across all three hosts.

The [documentation index](docs/README.md) defines its two audiences: **agent users**, who use promotion-agent to promote their products, and **agent maintainers**, who develop promotion-agent itself.

For agent users:

- [Using promotion-agent](docs/USING.md) and the [shared workflow](templates/WORKFLOW.md)
- [Review desk](docs/REVIEW-UI.md) and [compatibility](docs/COMPATIBILITY.md)
- [Helper reference](docs/HELPERS.md) (run by your agent)

For agent maintainers:

- [Contributing](CONTRIBUTING.md), [plan](docs/maintainers/PLAN.md) and [handoff](docs/maintainers/HANDOFF.md)
- [Architecture](docs/maintainers/ARCHITECTURE.md) and [release status](docs/maintainers/RELEASE.md)

![Promotion-agent: marketing work inside your agent](assets/opengraph.png)
