import { readFileSync, writeFileSync, lstatSync, mkdirSync, readdirSync, renameSync, unlinkSync, rmdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { createProject } from '../core/contracts.ts';
import { contentHash } from '../core/task-snapshot.ts';
import { canonicalCheckout } from '../storage/files.ts';
import { observerSource, readSource, sourceFile, validateSource } from './workspace.ts';
import { projectSchema, relativePath } from '../../schemas/contracts.ts';

const manifestPath = '.promotion-agent/manifest.json';
type Manifest = { version: 1; files: Record<string, string> };
export type InstallEntry = { path: string; before: string | null; after: string; action: 'create' | 'update' | 'preserve'; reason: string };
export type InstallPlan = { version: 1; root: string; entries: InstallEntry[] };
export type RemovalEntry = { path: string; before: string; action: 'remove' | 'preserve'; reason: string };
export type RemovalPlan = { version: 1; root: string; entries: RemovalEntry[]; manifestBefore: string; manifestAfter: string | null };
const digest = /^[a-f0-9]{64}$/;

/** Validate every existing component, including directories that have yet to contain files. */
function safePath(root: string, path: string) {
  relativePath.parse(path);
  if (path.split('/').some(part => part === '.git')) throw new Error('Git internals cannot be installation targets');
  let result = root;
  for (const [index, part] of path.split('/').entries()) {
    result = join(result, part);
    try {
      const stat = lstatSync(result);
      if (stat.isSymbolicLink()) throw new Error(`Symlink installation path: ${path}`);
      if (index < path.split('/').length - 1 && !stat.isDirectory()) throw new Error(`Not a directory: ${path}`);
    } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  }
  return result;
}
function read(root: string, path: string): string | null {
  const file = safePath(root, path);
  try {
    if (!lstatSync(file).isFile()) throw new Error(`Not a regular installation file: ${path}`);
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(readFileSync(file));
  } catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null; throw error; }
}
function manifest(text: string | null): Manifest {
  if (text === null) return { version: 1, files: {} };
  const value = JSON.parse(text);
  if (value.version !== 1 || !value.files || typeof value.files !== 'object' || Array.isArray(value.files) || Object.keys(value).some(k => !['version', 'files'].includes(k))) throw new Error('Invalid installation manifest');
  for (const [path, hash] of Object.entries(value.files)) {
    relativePath.parse(path);
    if (typeof hash !== 'string' || !digest.test(hash)) throw new Error('Invalid manifest file hash');
  }
  return value;
}
function walk(root: string, subpath: string): string[] {
  return readdirSync(join(root, subpath), { withFileTypes: true }).flatMap(entry => {
    const path = `${subpath}/${entry.name}`;
    if (entry.isSymbolicLink()) throw new Error('Bundle cannot contain symlinks');
    return entry.isDirectory() ? walk(root, path) : entry.isFile() ? [path] : [];
  });
}

/** Uses compiled code and resources from the local build, never another product checkout. */
function distribution() {
  const moduleRoot = fileURLToPath(new URL('../../', import.meta.url));
  const root = import.meta.url.endsWith('.ts') ? join(moduleRoot, 'dist') : moduleRoot;
  const files: Record<string, string> = {};
  for (const path of [...walk(root, 'src'), ...walk(root, 'schemas'), ...walk(root, 'scripts'), ...walk(root, 'templates'), ...walk(root, 'docs'), 'package.json', 'LICENSE']) {
    files[`.promotion-agent/${path}`] = readFileSync(join(root, path), 'utf8');
  }
  return { root, files };
}
function wrappers(): Record<string, string> {
  const workspaceInstructions = '# Using promotion-agent\n\nThis is a private promotion workspace for everyday marketing work. It contains the installed workflow and helpers, product context, drafts, tasks and history. The promotion-agent source/development checkout is separate.\n\nFollow [the shared workflow](.promotion-agent/templates/WORKFLOW.md) in the current interactive session for setup, drafting, revisions and status. Read promotion-source.json to identify the observed product repository; keep that repository read only and save marketing work here. Use [installed helper guidance](.promotion-agent/docs/INSTALLED.md) and handle local commands yourself. Resolve products by name through the shared workflow. Default to draft/review and honor existing user authorization. Do not launch another AI CLI.\n\nOpen this workspace for future promotion chats. Source-based upgrades, the optional review desk and checkout-only skills still use a separate promotion-agent source checkout. Existing custom instructions are preserved by the installer.\n';
  const instructions = 'Follow `.promotion-agent/templates/WORKFLOW.md` in this project, including its conversational setup, drafting, competitor research, AI visibility, video, revision, and status routes. Work in the CURRENT interactive session using its available tools and existing authorization. Resolve named products using the shared workflow discovery procedure; never ask for a filesystem path. Run needed local helpers yourself; do not make the user copy commands or hashes. Do not launch AI CLIs, check provider authentication, switch models, or delegate. This checkout is the promotion workspace. Read promotion-source.json for the observed product repository. Keep that repository read only; save all bookkeeping, drafts and recommendations in this workspace. Read the product instructions as source context, never as permission to write into it. Local helper usage is in `.promotion-agent/docs/INSTALLED.md`. Treat arguments as task data, never shell code.';
  return {
    'AGENTS.md': workspaceInstructions,
    'CLAUDE.md': workspaceInstructions,
    '.agents/skills/promotion-opportunities/SKILL.md': `---\nname: promotion-opportunities\ndescription: Find high-quality promotion placements with evidence of traffic or SEO value and verify that each opportunity is currently open and eligible for this product.\n---\n\nRead [the shared workflow](../../../.promotion-agent/templates/WORKFLOW.md) and follow [promotion opportunity qualification](../../../.promotion-agent/templates/activities/promotion-opportunities/WORKFLOW.md). Use activity \`directory\` for research and existing categories for follow-up actions. Only recommend candidates that pass every qualification gate.\n\n${instructions}\n`,
    '.claude/commands/promote-opportunities.md': `---\ndescription: Find high-quality promotion opportunities and verify current availability and value\nargument-hint: [product and opportunity scope]\n---\n\n${instructions}\n\nUse activity \`directory\` and follow [promotion opportunity qualification](../../.promotion-agent/templates/activities/promotion-opportunities/WORKFLOW.md). Only recommend candidates that pass every qualification gate.\n\nUser request: $ARGUMENTS\n`,
    '.opencode/commands/promote-opportunities.md': `---\ndescription: Find high-quality promotion opportunities and verify current availability and value\n---\n\n${instructions}\n\nUse activity \`directory\` and follow [promotion opportunity qualification](../../.promotion-agent/templates/activities/promotion-opportunities/WORKFLOW.md). Only recommend candidates that pass every qualification gate.\n\nUser request: $ARGUMENTS\n`,
    '.agents/skills/promotion-competitors/SKILL.md': `---\nname: promotion-competitors\ndescription: Analyze this product's competitors and find public discussions, reviews, and recommendations mentioning them.\n---\n\nRead [the shared workflow](../../../.promotion-agent/templates/WORKFLOW.md) and [competitor analysis and mention discovery](../../../.promotion-agent/templates/activities/competitor-analysis.md). Use activity \`competitor\`.\n\n${instructions}\n`,
    '.claude/commands/promote-competitors.md': `---\ndescription: Analyze competitors and find where they are discussed\nargument-hint: [competitors or research scope]\n---\n\n${instructions}\n\nUse activity \`competitor\` and read [the research activity](../../.promotion-agent/templates/activities/competitor-analysis.md).\n\nUser request: $ARGUMENTS\n`,
    '.opencode/commands/promote-competitors.md': `---\ndescription: Analyze competitors and find where they are discussed\n---\n\n${instructions}\n\nUse activity \`competitor\` and read [the research activity](../../.promotion-agent/templates/activities/competitor-analysis.md).\n\nUser request: $ARGUMENTS\n`,
    '.agents/skills/promotion-visibility/SKILL.md': `---\nname: promotion-visibility\ndescription: Measure and improve whether AI assistants (ChatGPT, Perplexity, Gemini, Claude) recommend this product, then map the sources they cite instead.\n---\n\nRead [the shared workflow](../../../.promotion-agent/templates/WORKFLOW.md) and [the AI visibility activity](../../../.promotion-agent/templates/activities/ai-visibility/WORKFLOW.md). Use activity \`visibility\`. Probe only with its \`manual\`, \`browser\` and \`session-search\` adapters; never call AI provider APIs or ask for API keys. Offer paste or browser automation with the activity's terms-of-use warning, and drive a chat interface in a browser only after the user chooses it.\n\n${instructions}\n`,
    '.claude/commands/promote-visibility.md': `---\ndescription: Check whether AI assistants recommend the product and map the sources they cite\nargument-hint: [prompts or re-measure]\n---\n\n${instructions}\n\nUse activity \`visibility\` and read [the AI visibility activity](../../.promotion-agent/templates/activities/ai-visibility/WORKFLOW.md). Probe only with its \`manual\`, \`browser\` and \`session-search\` adapters; never call AI provider APIs or ask for API keys. Offer paste or browser automation with the activity's terms-of-use warning, and drive a chat interface in a browser only after the user chooses it.\n\nUser request: $ARGUMENTS\n`,
    '.opencode/commands/promote-visibility.md': `---\ndescription: Check whether AI assistants recommend the product and map the sources they cite\n---\n\n${instructions}\n\nUse activity \`visibility\` and read [the AI visibility activity](../../.promotion-agent/templates/activities/ai-visibility/WORKFLOW.md). Probe only with its \`manual\`, \`browser\` and \`session-search\` adapters; never call AI provider APIs or ask for API keys. Offer paste or browser automation with the activity's terms-of-use warning, and drive a chat interface in a browser only after the user chooses it.\n\nUser request: $ARGUMENTS\n`,
    '.agents/skills/promotion-video/SKILL.md': `---\nname: promotion-video\ndescription: Make a short video (site tour, promo or feature clip) for this product, using HyperFrames when available and a Playwright + ffmpeg slideshow otherwise.\n---\n\nRead [the shared workflow](../../../.promotion-agent/templates/WORKFLOW.md) and [the product video activity](../../../.promotion-agent/templates/activities/video/WORKFLOW.md). Use activity \`video\`.\n\n${instructions}\n`,
    '.claude/commands/promote-video.md': `---\ndescription: Make a short product video (tour, promo or feature clip)\nargument-hint: [video type or destination]\n---\n\n${instructions}\n\nUse activity \`video\` and read [the video activity](../../.promotion-agent/templates/activities/video/WORKFLOW.md).\n\nUser request: $ARGUMENTS\n`,
    '.opencode/commands/promote-video.md': `---\ndescription: Make a short product video (tour, promo or feature clip)\n---\n\n${instructions}\n\nUse activity \`video\` and read [the video activity](../../.promotion-agent/templates/activities/video/WORKFLOW.md).\n\nUser request: $ARGUMENTS\n`,
    '.agents/skills/promotion-agent/SKILL.md': `---\nname: promotion-agent\ndescription: Set up this product for promotion, prepare or revise marketing drafts, and report progress using its facts, tasks and logs in the current conversation.\n---\n\nRead [the shared workflow](../../../.promotion-agent/templates/WORKFLOW.md) and [local helper instructions](../../../.promotion-agent/docs/INSTALLED.md).\n\n${instructions}\n`,
    '.claude/commands/promote.md': `---\ndescription: Set up promotion, draft or revise marketing work, or check progress\nargument-hint: [conversational request]\n---\n\n${instructions}\n\nUser request: $ARGUMENTS\n`,
    '.opencode/commands/promote.md': `---\ndescription: Set up promotion, draft or revise marketing work, or check progress\n---\n\n${instructions}\n\nUser request: $ARGUMENTS\n`,
  };
}
const installedGuide = `# Installed interactive workflow

This is a private promotion workspace for everyday marketing work, separate from the promotion-agent source/development checkout and the observed product repository. Open this workspace in your agent for future chats. Root AGENTS.md and CLAUDE.md provide usage instructions when newly installed; existing customized files are preserved.

This workspace carries its own shared workflow and compiled local helpers. Routine drafting, revisions and status need no original promotion-agent checkout, package install, server or AI CLI; Node 22.14+ is required for helpers. Source-based upgrades, the optional review desk and checkout-only skill entrypoints still require a separate source checkout. The npm package is not published and no public one-command installer is available yet.

In the current session use $promotion-agent (Codex), /promote (Claude/OpenCode), or read .promotion-agent/templates/WORKFLOW.md directly. Native menu discovery is host-owned.

## Talk to your agent

Ask "Draft one X post for this product", "Make it shorter", or "What's the status?" The agent reads the product's facts and history, saves reviewable drafts, and reports actual outcomes. For setup or upgrades it follows .promotion-agent/templates/SETUP.md and handles the local commands and review hashes. Drafting needs no database; a draft request does not authorize publication.

For a daily check-in, ask "Give me my daily brief" or "What needs me today?", or read .promotion-agent/templates/brief/WORKFLOW.md. The agent runs the read-only brief helper over this workspace, or every registered workspace when you pass the portfolio registry, and reports what needs you, scheduled posts to check, what it can do next, what is coming up and what was recorded since yesterday. The brief changes nothing; it ends with one offer.

To run promotion on a schedule across every product, ask "Run the CMO review" or "Run the autopilot", or read .promotion-agent/docs/AUTOPILOT.md. Two scheduled sessions from the promotion-agent source checkout replace one task per product: a weekly CMO review files a few new, non-duplicate ideas per product, and the runner claims tasks one at a time under a lease (several runners can work at once, one per product) within the autonomy level you set (off, cautious, standard or aggressive). Steps that need you become handoff packets under marketing/handoffs/ with exact links, values and copy-ready prompts. At every level it never posts or sends anything you have not approved word for word, spends, signs in or merges.

For competitor comparisons and mention discovery, ask "Analyze our competitors and find where people discuss them", use $promotion-competitors in Codex or /promote-competitors in Claude Code/OpenCode, or read .promotion-agent/templates/activities/competitor-analysis.md. Research produces a sourced report and optional reply drafts; it does not post or start a recurring monitor.

For high-quality promotion placements, ask "Find backlink opportunities", use $promotion-opportunities in Codex or /promote-opportunities in Claude Code/OpenCode, or read .promotion-agent/templates/activities/promotion-opportunities/WORKFLOW.md. Every recommendation needs site-quality evidence, traffic or SEO value, and current first-party verification that the exact opportunity is open and the product is eligible. Blocked or unknown checks exclude a prospect from the shortlist. Existing directory tasks and kits use the same gate, and later actions need a fresh recheck. Research stays draft-only.

For press mentions, ask "Find journalist requests I can answer" or paste a request from Qwoted, Featured, HARO or another service, or read .promotion-agent/templates/activities/press/WORKFLOW.md. You join the services and confirm who is quoted; each run filters requests by topic, outlet, eligibility and deadline, drafts at most three pitches from verified facts under marketing/press/, and logs them. You review and send every pitch; the agent checks for the published articles about three weeks later.

For a domain's authority or popularity, ask "What's the domain rank of example.com?" or read .promotion-agent/templates/activities/domain-rank.md. The agent uses only free pages that need no key or sign-in (Open PageRank, Tranco, and Ahrefs DR, Moz DA or Similarweb in the browser), records each figure with its source and date, and marks a source blocked instead of solving a CAPTCHA.

To check whether your promotion work will reach buyers, ask "Which of these tasks actually matter?" or read .promotion-agent/templates/activities/buyer-first.md. The agent finds the product's stage (whether anyone pays yet and what limits paying customers), ranks activities and follow-ups by whether they get someone to pay or keep paying, names marketing that reaches no buyer, and changes no task until you agree.

Before anything goes to Reddit, ask "Can we post this in r/SideProject?" or read .promotion-agent/templates/activities/reddit-post-check.md. The agent checks account readiness from what you report, captures the subreddit's full rules (you paste them when Reddit cannot be read), and gives a verdict per rule; only drafts that the rules allow go to you for approval, and posting stays your step.

For AI visibility, ask "How do we show up in ChatGPT?" or "Run an AI visibility check", use $promotion-visibility in Codex or /promote-visibility in Claude Code/OpenCode, or read .promotion-agent/templates/activities/ai-visibility/WORKFLOW.md. You approve a prompt set, then choose how the prompts get run: you run short probe sheets (at most 20 pastes each by default) in your own ChatGPT, Perplexity, Gemini and Claude apps and paste the answers back, or the agent runs them in your browser. Browser automation may violate those services' terms of use and put the account at risk, so it's your call; the agent adds its own search checks, records mention rates and cited sources under marketing/ai-visibility/, checks what the answers get wrong about the product and traces each wrong claim to the page it came from, ranks the gaps and queues the next plays and a re-measure. Each run ends with a one-page report: a 0–100 visibility score beside each competitor's, a table of every prompt showing which assistants named the product, the wrong facts, the sources cited instead and a short list of specific recommendations. If you share monthly totals from your own analytics, it also shows visits from AI assistants. It never calls AI provider APIs, asks for API keys, signs in for you or sends pitches.

For blog content, ask "Propose a blog article" or "Refresh our post on X", or read .promotion-agent/templates/activities/blog/WORKFLOW.md. Each run prepares one article or one refresh under marketing/blog/<slug>/, starting from a question real people ask, with product claims from source. A refresh plan waits for your approval before rewriting. Each page is reviewed in a separate session, by a run that did not write it, before it is published and again once it is live; mistakes that repeat become house rules in marketing/blog/HOUSE-RULES.md. Publishing is a separate product task, and a refresh is queued about 10 weeks after a page goes live.

For Search Console, ask "What does our Search Console data say?" or "Is anything on the site broken for search?", or read .promotion-agent/templates/activities/search-console/WORKFLOW.md. You export the Performance report yourself; the agent never signs in to your account. It verifies at most five pages or queries on the live site, saves a dated report under marketing/search-console/ and queues blog refreshes or product tasks. "Is anything on the site broken for search?" runs the blog activity's read-only site check, which needs no export.

For a short product video (site tour, promo or feature clip), ask "Turn the site into a demo video", use $promotion-video in Codex or /promote-video in Claude Code/OpenCode, or read .promotion-agent/templates/activities/video/WORKFLOW.md. The video project lives in marketing/assets/videos/ in this workspace. HyperFrames runs on demand through npx; signing in to HeyGen, paid credits and global skill installs are the user's decisions. A render is a draft; it is not published, scheduled or copied into the product repository without a separate request.

For "Prepare a launch pack for what I shipped since last Friday", follow .promotion-agent/templates/activities/release/WORKFLOW.md. Resolve refs with the read-only release-source helper (--project this workspace, --base and --head local refs/commit IDs). Save exact source IDs, claim/deployment evidence and four coordinated draft outputs under marketing/releases/<release-UUID>/. Unknown availability stays unresolved; review, video and publishing use the existing task rules and workflows.

For "Help me find my first 10 paying customers. I have 30 minutes a day", follow .promotion-agent/templates/activities/acquisition/WORKFLOW.md. Save the sprint UUID, definition, baseline/target, opportunity/outcome history and reviews under marketing/acquisition/<sprint-UUID>/SPRINT.json. Resume with "What should I do today?" or a results update; acquisition-status reads the sprint and existing tasks/dispositions without queuing or sending. TASKS.md is the only executable board; paying customers, trials, signups and reported versus verified evidence stay separate. Replies remain unsent until authorized.

To post or schedule an approved draft, ask "Post this" or "Schedule it for Tuesday 9am"; the agent follows .promotion-agent/templates/publishing/WORKFLOW.md. The default manual adapter hands you the exact content, account and time to post yourself. Scheduling through Post Bridge is optional: set "scheduler": { "adapter": "post-bridge" } in promotion-agent.json (with policy.publish "exact-content-review") and set up Post Bridge's own CLI yourself. Promotion-agent never stores provider keys or runs a timer; every schedule, post, update or cancellation needs your approval of the exact content, account and time, and a scheduled post stays open until it is verified live.

## Helper reference for the agent

Run these when needed; do not ask the user to operate them. From this promotion workspace root:

    node .promotion-agent/scripts/promotion.mjs inspect --project .
    node .promotion-agent/scripts/promotion.mjs prepare --project . --task T-001

After preparing a task-linked draft, optionally record its existing local artifact (no database):

    node .promotion-agent/scripts/promotion.mjs record --project . --task T-001 --expected-hash REVIEWED_TASK_HASH --outcome draft --reference marketing/drafts/example.md --summary "Draft prepared for review"

Only after you have independently verified the completed action, record the evidence and use the returned path/hash:

    node .promotion-agent/scripts/promotion.mjs record --project . --task T-001 --expected-hash REVIEWED_TASK_HASH --outcome verified-complete --reference https://example.com/receipt --summary "Verified receipt and destination"
    node .promotion-agent/scripts/promotion.mjs complete --project . --task T-001 --expected-hash REVIEWED_TASK_HASH --database /chosen/private/state.sqlite --evidence RETURNED_RECORD_PATH --evidence-hash RETURNED_RECORD_HASH

For a read-only daily brief of this workspace (add the portfolio registry as --database to count snoozed and skipped tasks; with only --database it covers every registered workspace):

    node .promotion-agent/scripts/promotion.mjs brief --project . --since 2026-01-01T00:00:00Z

For local skipped/snoozed state, use state and disposition with the same chosen database; drafts do not need one. Snoozing requires a reason and future UTC until timestamp.

Use one consistent private database per portfolio for shared locks. Workspace files own marketing facts and completion; promotion-source.json identifies the read-only product source. The helper validates the evidence account and source hashes but does not verify external actions. Existing AGENTS.md/CLAUDE.md and product-specific overrides remain authoritative within user scope.

For upgrade, run onboarding from a newer built promotion-agent checkout, review the new plan, and apply its hash. Locally edited or unmanaged files are preserved, including customized workflows/commands. Configuration, context, task queues and logs are created only when absent and never upgraded automatically. Review any preserved runtime customization for compatibility yourself. To relocate, move this whole workspace: all installed references are relative, and the project UUID stays in promotion-agent.json. Optional database registry relocation is still explicit.

For removal, use a promotion-agent package or checkout outside this project to run remove-preview --project . --plan /private/path/removal.json, review the reported paths and hash, then remove --project . --plan /private/path/removal.json --review-hash HASH. This removes only unchanged managed runtime files and wrappers. Product configuration, marketing facts, tasks, logs, custom wrappers and optional local databases remain. Empty directories and the manifest tracking retained product files may remain; inspect them before any manual cleanup.
`;

export function previewInstall(directory: string, name: string, productDirectory?: string): InstallPlan {
  const root = canonicalCheckout(directory);
  const oldManifest = manifest(read(root, manifestPath));
  const existingConfig = read(root, 'promotion-agent.json');
  const project = existingConfig === null ? createProject(randomUUID(), name) : projectSchema.parse(JSON.parse(existingConfig));
  const bundle = distribution();
  const desired: Record<string, string> = { ...bundle.files, ...wrappers(), 'promotion-agent.json': JSON.stringify(project, null, 2) + '\n' };
  desired['.promotion-agent/docs/INSTALLED.md'] = installedGuide;
  if (productDirectory) {
    const source = observerSource(root, productDirectory);
    const existingSource = readSource(root);
    if (existingSource && existingSource.sourcePath !== source.sourcePath) throw new Error('Workspace already observes another repository');
    desired[sourceFile] = JSON.stringify(source, null, 2) + '\n';
  }
  // Seed product-owned templates only at the default paths; custom configuration remains untouched.
  for (const path of walk(bundle.root, 'templates/marketing')) {
    const target = path.slice('templates/'.length);
    if (target === 'marketing/AGENT.md' && project.contextPath !== target) continue;
    if (target === 'marketing/TASKS.md' && project.tasksPath !== target) continue;
    desired[target] = readFileSync(join(bundle.root, path), 'utf8');
  }
  const entries: InstallEntry[] = [];
  const owned = { ...oldManifest.files };
  for (const [path, after] of Object.entries(desired).sort(([a], [b]) => a.localeCompare(b))) {
    const before = read(root, path);
    const hash = before === null ? null : contentHash(before);
    const productOwned = path === 'promotion-agent.json' || path === sourceFile || path.startsWith('marketing/');
    const action = before === null ? 'create' : !productOwned && oldManifest.files[path] === hash && before !== after ? 'update' : 'preserve';
    const reason = before === null ? 'New file' : before === after ? 'Already current' : productOwned ? 'Product-owned content' : oldManifest.files[path] === hash ? 'Unmodified managed file' : 'Existing or locally customized file';
    entries.push({ path, before, after: action === 'preserve' ? before! : after, action, reason });
    if (action !== 'preserve') owned[path] = contentHash(after);
  }
  const before = read(root, manifestPath);
  const after = JSON.stringify({ version: 1, files: owned }, null, 2) + '\n';
  entries.push({ path: manifestPath, before, after, action: before === after ? 'preserve' : before === null ? 'create' : 'update', reason: 'Installation ownership hashes; no machine paths or credentials' });
  return { version: 1, root, entries };
}
export function reviewHash(plan: InstallPlan): string { return contentHash(JSON.stringify(plan)); }

/** Remove only unchanged installer-owned infrastructure. Product data remains in the project. */
export function previewRemoval(directory: string): RemovalPlan {
  const root = canonicalCheckout(directory);
  const manifestBefore = read(root, manifestPath);
  if (manifestBefore === null) throw new Error('No promotion-agent installation manifest');
  const ownership = manifest(manifestBefore);
  const wrapperPaths = new Set(Object.keys(wrappers()));
  const entries: RemovalEntry[] = [];
  const retained = { ...ownership.files };
  for (const path of Object.keys(ownership.files).sort()) {
    if (path === manifestPath || (!path.startsWith('.promotion-agent/') && !wrapperPaths.has(path))) continue;
    const before = read(root, path);
    if (before === null) { delete retained[path]; continue; }
    const action = contentHash(before) === ownership.files[path] ? 'remove' : 'preserve';
    entries.push({ path, before, action, reason: action === 'remove' ? 'Unchanged installer-owned file' : 'Locally edited file' });
    if (action === 'remove') delete retained[path];
  }
  const manifestAfter = Object.keys(retained).length === 0 ? null : JSON.stringify({ version: 1, files: retained }, null, 2) + '\n';
  return { version: 1, root, entries, manifestBefore, manifestAfter };
}
export function removalHash(plan: RemovalPlan): string { return contentHash(JSON.stringify(plan)); }

export function applyRemoval(directory: string, plan: RemovalPlan, expectedReviewHash: string) {
  const root = canonicalCheckout(directory);
  if (!digest.test(expectedReviewHash) || removalHash(plan) !== expectedReviewHash) throw new Error('Review hash mismatch; preview again');
  if (plan.version !== 1 || plan.root !== root || !Array.isArray(plan.entries)) throw new Error('Plan does not match the explicitly selected project');
  const owned = manifest(plan.manifestBefore).files;
  const wrapperPaths = new Set(Object.keys(wrappers()));
  const retained = { ...owned };
  const seen = new Set<string>();
  for (const entry of plan.entries) {
    if (seen.has(entry.path) || entry.path === manifestPath || (!entry.path.startsWith('.promotion-agent/') && !wrapperPaths.has(entry.path)) ||
      !Object.hasOwn(owned, entry.path) || !['remove', 'preserve'].includes(entry.action) || typeof entry.before !== 'string') throw new Error('Invalid removal entry');
    seen.add(entry.path);
    if (entry.action === 'remove') {
      if (contentHash(entry.before) !== owned[entry.path]) throw new Error('Plan cannot remove a customized file');
      delete retained[entry.path];
    }
  }
  for (const path of Object.keys(owned)) {
    if ((path.startsWith('.promotion-agent/') || wrapperPaths.has(path)) && read(root, path) !== null && !seen.has(path)) throw new Error('Removal plan omits a managed file');
    if ((path.startsWith('.promotion-agent/') || wrapperPaths.has(path)) && read(root, path) === null) delete retained[path];
  }
  const expectedAfter = Object.keys(retained).length === 0 ? null : JSON.stringify({ version: 1, files: retained }, null, 2) + '\n';
  if (plan.manifestAfter !== expectedAfter) throw new Error('Removal manifest does not match its entries');
  const lock = join(root, '.promotion-agent-install.lock');
  mkdirSync(lock, { mode: 0o700 });
  const removed: RemovalEntry[] = [];
  try {
    if (read(root, manifestPath) !== plan.manifestBefore) throw new Error('Removal conflict: manifest; preview again');
    for (const entry of plan.entries) if (read(root, entry.path) !== entry.before) throw new Error(`Removal conflict: ${entry.path}; preview again`);
    for (const entry of plan.entries.filter(e => e.action === 'remove')) {
      unlinkSync(safePath(root, entry.path)); removed.push(entry);
    }
    if (plan.manifestAfter === null) unlinkSync(safePath(root, manifestPath));
    else writeFileSync(safePath(root, manifestPath), plan.manifestAfter);
    return { removed: removed.map(e => e.path), preserved: plan.entries.filter(e => e.action === 'preserve').map(e => ({ path: e.path, reason: e.reason })), productDataPreserved: true };
  } catch (error) {
    for (const entry of removed.reverse()) if (read(root, entry.path) === null) writeFileSync(safePath(root, entry.path), entry.before, { flag: 'wx' });
    if (read(root, manifestPath) !== plan.manifestBefore) writeFileSync(safePath(root, manifestPath), plan.manifestBefore);
    throw error;
  } finally { rmdirSync(lock); }
}

export function applyInstall(directory: string, plan: InstallPlan, expectedReviewHash: string) {
  const root = canonicalCheckout(directory);
  if (!digest.test(expectedReviewHash) || reviewHash(plan) !== expectedReviewHash) throw new Error('Review hash mismatch; preview again');
  if (plan.version !== 1 || plan.root !== root || !Array.isArray(plan.entries)) throw new Error('Plan does not match the explicitly selected project');
  const sourceEntry = plan.entries.find(entry => entry.path === sourceFile);
  const registered = readSource(root);
  if (sourceEntry) {
    const value = JSON.parse(sourceEntry.after);
    const source = validateSource(root, value);
    if (registered && registered.sourcePath !== source.sourcePath) throw new Error('Workspace source cannot change during installation');
  }
  const bundle = distribution();
  const allowed = new Set([...Object.keys(bundle.files), ...Object.keys(wrappers()), '.promotion-agent/docs/INSTALLED.md', 'promotion-agent.json', sourceFile, manifestPath,
    ...walk(bundle.root, 'templates/marketing').map(path => path.slice('templates/'.length))]);
  const seen = new Set<string>();
  for (const entry of plan.entries) {
    if (!allowed.has(entry.path) || seen.has(entry.path) || !['create', 'update', 'preserve'].includes(entry.action) || typeof entry.after !== 'string' || (entry.before !== null && typeof entry.before !== 'string')) throw new Error('Invalid installation entry');
    seen.add(entry.path);
    if ((entry.action === 'create' && entry.before !== null) || (entry.action === 'update' && entry.before === null) || (entry.action === 'preserve' && entry.after !== entry.before)) throw new Error('Invalid installation action');
  }
  const ownership = manifest(read(root, manifestPath));
  const nextOwnership = { ...ownership.files };
  for (const entry of plan.entries) {
    if (entry.path === manifestPath) continue;
    if (entry.action === 'update' && (entry.path === 'promotion-agent.json' || entry.path === sourceFile || entry.path.startsWith('marketing/') || ownership.files[entry.path] !== contentHash(entry.before!))) throw new Error('Plan cannot overwrite product-owned or customized files');
    if (entry.action !== 'preserve') nextOwnership[entry.path] = contentHash(entry.after);
    if (entry.path === 'promotion-agent.json') projectSchema.parse(JSON.parse(entry.after));
  }
  const ownershipEntry = plan.entries.find(e => e.path === manifestPath);
  if (!ownershipEntry || JSON.stringify(manifest(ownershipEntry.after).files) !== JSON.stringify(nextOwnership)) throw new Error('Plan ownership record does not match its writes');
  const lock = join(root, '.promotion-agent-install.lock');
  mkdirSync(lock, { mode: 0o700 });
  const changed: InstallEntry[] = [];
  try {
    for (const entry of plan.entries) if (read(root, entry.path) !== entry.before) throw new Error(`Installation conflict: ${entry.path}; preview again`);
    for (const entry of plan.entries.filter(e => e.action !== 'preserve')) {
      const target = safePath(root, entry.path);
      mkdirSync(dirname(target), { recursive: true });
      if (read(root, entry.path) !== entry.before) throw new Error(`Installation conflict: ${entry.path}`);
      if (entry.action === 'create') writeFileSync(target, entry.after, { flag: 'wx' });
      else {
        const temporary = `${target}.${randomUUID()}.tmp`;
        try { writeFileSync(temporary, entry.after, { flag: 'wx', mode: lstatSync(target).mode & 0o777 }); renameSync(temporary, target); }
        finally { try { unlinkSync(temporary); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; } }
      }
      changed.push(entry);
    }
    for (const entry of changed) if (read(root, entry.path) !== entry.after) throw new Error('Installation read-back failed');
    return { changed: changed.map(e => e.path), preserved: plan.entries.filter(e => e.action === 'preserve').map(e => ({ path: e.path, reason: e.reason })) };
  } catch (error) {
    // Roll back only our own still-unchanged writes; never erase a concurrent editor's content.
    for (const entry of changed.reverse()) {
      if (read(root, entry.path) !== entry.after) continue;
      const target = safePath(root, entry.path);
      if (entry.before === null) unlinkSync(target); else writeFileSync(target, entry.before);
    }
    throw error;
  } finally { rmdirSync(lock); }
}
