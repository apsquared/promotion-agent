import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { previewInstall, applyInstall, reviewHash, previewRemoval, applyRemoval, removalHash } from '../src/onboarding/install.ts';
import { prepareTask, recordTaskEvidence } from '../src/interactive/tasks.ts';
import { reviewData } from '../src/review/data.ts';
import { reviewPrompt } from '../src/review/prompts.js';
import { promptCategory } from '../src/core/task-prompt.ts';

const entrypoints = ['.agents/skills/promotion-visibility/SKILL.md', '.claude/commands/promote-visibility.md', '.opencode/commands/promote-visibility.md'];
const activityDir = 'templates/activities/ai-visibility';
function links(file) {
  return [...readFileSync(file, 'utf8').matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)].map(([, href]) => resolve(dirname(file), href));
}
function verifyLinks(file, expectedActivity) {
  const found = links(file);
  assert.ok(found.includes(expectedActivity), `Activity not reachable from ${file}`);
  for (const link of found) assert.ok(existsSync(link), `Missing linked resource: ${link}`);
}
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'promotion-visibility-'));
  const project = join(root, 'product');
  cpSync('examples/example-desk', project, { recursive: true });
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return { root, project };
}

test('shared workflow routes AI visibility requests to the one canonical activity with its budget', () => {
  const workflow = readFileSync('templates/WORKFLOW.md', 'utf8');
  const route = workflow.split('\n').find(line => line.startsWith('- **"How do we show up in ChatGPT?"'));
  assert.ok(route, 'AI visibility request route missing');
  assert.match(route, /activity `visibility`/);
  assert.match(route, /`manual`.*`browser`.*`session-search`/);
  assert.match(route, /only after the user chooses it/);
  assert.ok(links('templates/WORKFLOW.md').includes(resolve(activityDir, 'WORKFLOW.md')));
  const row = workflow.split('\n').find(line => line.startsWith('| visibility |'));
  assert.ok(row, 'AI visibility budget row missing');
  assert.match(row, /20–30 prompts/);
  assert.match(row, /mention rates.*citations.*gap map/);
  const procedure = resolve(activityDir, 'WORKFLOW.md');
  const referenced = links(procedure);
  for (const link of referenced) assert.ok(existsSync(link), `Missing linked resource: ${link}`);
  for (const name of readdirSync(activityDir).filter(n => n !== 'WORKFLOW.md'))
    assert.ok(referenced.includes(resolve(activityDir, name)), `${name} is not linked from the AI visibility procedure`);
  const text = readFileSync(procedure, 'utf8');
  for (const boundary of ['Do not call AI provider APIs', 'ask the user for API keys', 'not a probe result', 'Never ask a model where an answer came from', 'per-product decision', 'marketing/ai-visibility/', 'k of N', 'Not before', 'at most 20 pastes by default', 'next uncovered slots'])
    assert.ok(text.includes(boundary), `Procedure lacks boundary: ${boundary}`);
});

test('AI visibility entrypoints share the activity and remain portable, owned and customization-safe', t => {
  const { root, project } = fixture(t);
  const sourceActivity = resolve(activityDir, 'WORKFLOW.md');
  for (const path of entrypoints) {
    verifyLinks(resolve(path), sourceActivity);
    assert.doesNotMatch(readFileSync(path, 'utf8'), /^model:|^agent:|^context:\s*fork|^subtask:|!`/m);
  }
  const plan = previewInstall(project, 'Ignored existing name');
  applyInstall(project, plan, reviewHash(plan));
  const moved = join(root, 'relocated');
  renameSync(project, moved);
  const installedActivity = join(moved, '.promotion-agent', activityDir, 'WORKFLOW.md');
  for (const path of entrypoints) verifyLinks(join(moved, path), installedActivity);
  for (const name of readdirSync(activityDir))
    assert.equal(readFileSync(join(moved, '.promotion-agent', activityDir, name), 'utf8'), readFileSync(join(activityDir, name), 'utf8'));
  for (const link of links(installedActivity)) assert.ok(existsSync(link), `Missing installed resource: ${link}`);
  const customized = join(moved, entrypoints[0]);
  writeFileSync(customized, 'User-customized visibility workflow\n');
  const upgraded = previewInstall(moved, 'Ignored');
  assert.equal(upgraded.entries.find(e => e.path === entrypoints[0]).action, 'preserve');
  applyInstall(moved, upgraded, reviewHash(upgraded));
  const removal = previewRemoval(moved);
  applyRemoval(moved, removal, removalHash(removal));
  assert.equal(readFileSync(customized, 'utf8'), 'User-customized visibility workflow\n');
  for (const path of entrypoints.slice(1)) assert.equal(existsSync(join(moved, path)), false);
});

test('AI visibility run task records draft results and gap map and stays open in the review handoff', t => {
  const { project } = fixture(t);
  const taskFile = join(project, 'marketing/TASKS.md');
  const markdown = '# Marketing tasks\n\n## Open\n\n- [ ] T-601 | 2026-11-02 | P1 | visibility | Run AI visibility baseline\n      URL: https://example-desk.example\n      Materials: Approved prompt set version 1; probe ChatGPT, Perplexity, Gemini and Claude.\n\n## Done\n';
  writeFileSync(taskFile, markdown);
  for (const alias of ['visibility', 'ai-visibility', 'GEO', 'aeo']) assert.equal(promptCategory(alias), 'visibility');
  const prepared = prepareTask(project, 'T-601');
  assert.ok(prepared.prompt.includes('AI visibility activity'));
  assert.ok(prepared.prompt.includes('do not call AI provider APIs'));
  assert.ok(prepared.prompt.includes('at most 20 pastes'));
  const runDir = join(project, 'marketing/ai-visibility/2026-11-02');
  mkdirSync(runDir, { recursive: true });
  const run = 'marketing/ai-visibility/2026-11-02/RUN.md';
  const gaps = 'marketing/ai-visibility/2026-11-02/GAPS.md';
  writeFileSync(join(project, run), '# Fictional AI visibility run\n\nSynthetic test record only; no engine was probed.\n');
  writeFileSync(join(project, gaps), '# Fictional citation gap map\n\nSynthetic test record only.\n');
  recordTaskEvidence(project, 'T-601', prepared.revision, 'draft', run, 'Synthetic run results ready for review');
  recordTaskEvidence(project, 'T-601', prepared.revision, 'draft', gaps, 'Synthetic gap map ready for review');
  const data = reviewData(project);
  const task = data.tasks.find(t => t.taskId === 'T-601');
  assert.equal(task.category, 'visibility');
  assert.equal(task.status, 'open');
  assert.deepEqual(task.drafts.map(d => d.reference).sort(), [gaps, run].sort());
  const handoff = reviewPrompt(data, task);
  assert.equal(handoff.target, 'promotion');
  assert.ok(handoff.text.includes(run) && handoff.text.includes(gaps));
  assert.equal(readFileSync(taskFile, 'utf8'), markdown);
});

test('AI visibility checks each claim about the product and traces wrong ones to their source', () => {
  const text = readFileSync(resolve(activityDir, 'WORKFLOW.md'), 'utf8');
  assert.ok(text.includes('## 4. Check the facts'), 'fact check section missing');
  assert.ok(text.includes('](#4-check-the-facts)'), 'prompt set does not point to the fact check');
  for (const rule of [
    'from discovery answers where it is one option in a list',
    'only when the product is the nearest brand named before it',
    '`accurate`, `false`, `outdated` or `unverifiable`',
    'the URL the answer cited for it',
    "competitors' comparison and alternatives pages",
    '`source not found`',
    'Never ask a model where it got a claim, and never guess a source',
    '**Fix wrong facts at their source first**',
    'unsent correction request',
    'fixed at its source (with the task), still repeated, or gone',
    '`ACCURACY.md`',
  ]) assert.ok(text.includes(rule), `fact check lacks: ${rule}`);
  const records = readFileSync(resolve(activityDir, 'RECORDS.md'), 'utf8');
  assert.match(records, /## ACCURACY\.md/);
  assert.match(records, /\| # \| Claim \(quoted\) \| Prompt · engine · mode · run \| Label \| Truth \(page\) \| Source of the wrong version \| Answers repeating it \|/);
  assert.match(readFileSync('templates/WORKFLOW.md', 'utf8').split('\n').find(line => line.startsWith('| visibility |')), /fact check tracing each wrong claim to its source page/);
  const prompt = readFileSync('src/core/task-prompt.ts', 'utf8');
  assert.match(prompt, /trace each false or outdated one to the page it came from, in ACCURACY\.md/);
});

test('AI visibility ends every run with a one-page report: score, prompts table, sources and specific recommendations', () => {
  const text = readFileSync(resolve(activityDir, 'WORKFLOW.md'), 'utf8');
  for (const section of ['## Score', '## Report the results', '## Save']) assert.ok(text.includes(section), `procedure lacks ${section}`);
  for (const rule of [
    'answers that name the product ÷ discovery answers probed × 100',
    'entity prompts contain the product\'s name',
    '`session-search` results are not engine answers',
    'Score each tracked competitor the same way',
    'Always print the fraction behind the score',
    'mark it `provisional`',
    '**Accuracy** sits beside the score, never inside it',
    'No answers yet means no score',
    '`✓ #n` (named at position n), `✗` (not named) or `–` (not probed)',
    'at most five numbered actions',
    'a recommendation the user can\'t act on today is not one',
    'Compare scores only when the prompt-set version, engines and slots match',
    '](RECORDS.md#reportmd)',
  ]) assert.ok(text.includes(rule), `report rules lack: ${rule}`);
  const records = readFileSync(resolve(activityDir, 'RECORDS.md'), 'utf8');
  const report = records.slice(records.indexOf('## REPORT.md'), records.indexOf('## PROMPTS.md'));
  assert.ok(report.length > 0, 'REPORT.md shape missing');
  const order = ['**Score:', 'Competitors on the same answers:', 'Accuracy:', 'Change:', 'Visits from AI assistants:', '## Prompts', '## Wrong facts', '## Top sources cited instead', '## Recommendations', 'Re-measure on or after', 'Limits:'];
  const positions = order.map(marker => report.indexOf(marker));
  for (const [i, marker] of order.entries()) assert.ok(positions[i] >= 0, `REPORT.md example lacks ${marker}`);
  assert.deepEqual([...positions].sort((a, b) => a - b), positions, 'REPORT.md sections out of order');
  assert.match(report, /\| ID \| Prompt \| ChatGPT \| Perplexity \| Gemini \| Claude \| Named instead \|/);
  // The fictional example's score agrees with its fraction.
  const [, score, k, n] = report.match(/\*\*Score: (\d+) \/ 100 · [a-z ]+\*\* — named in (\d+) of (\d+)/);
  assert.equal(Number(score), Math.round((Number(k) / Number(n)) * 100));
  assert.match(records, /## Score\n\nDiscovery answers \(entity prompts excluded\)/);
  assert.match(readFileSync('src/core/task-prompt.ts', 'utf8'), /Write REPORT\.md in the activity's fixed shape/);
  assert.match(readFileSync('templates/WORKFLOW.md', 'utf8').split('\n').find(line => line.startsWith('| visibility |')), /one-page report with a 0–100 score/);
});

test('AI visibility offers paste or browser automation, warns about terms of use and leaves the choice to the user', () => {
  const text = readFileSync(resolve(activityDir, 'WORKFLOW.md'), 'utf8');
  assert.ok(text.includes('### Choose paste or browser') && text.includes('### `browser`'), 'browser choice sections missing');
  for (const rule of [
    '**Automating these services may violate their terms of use**',
    "It's your decision and your risk.",
    'Never choose `browser` for the user, never treat silence or a task\'s wording as the choice',
    'Without a choice, use `manual`.',
    'terms risk accepted by the owner on <date>',
    'Never sign in, enter credentials, solve or bypass a CAPTCHA or bot check',
    'give the user the remaining slots as a `manual` probe sheet',
    'only when the marketing context records the standing choice',
    'Do not call AI provider APIs, launch AI CLIs or ask the user for API keys.',
    'Count only `manual` and `browser` answers',
  ]) assert.ok(text.includes(rule), `browser option lacks: ${rule}`);
  for (const path of entrypoints) {
    const entry = readFileSync(path, 'utf8');
    assert.match(entry, /`manual`, `browser` and `session-search`/, `${path} does not offer the browser option`);
    assert.match(entry, /terms-of-use warning/, `${path} does not carry the warning`);
    assert.match(entry, /only after the user chooses it/, `${path} lets the agent choose`);
    assert.doesNotMatch(entry, /browser-driven chat interfaces/, `${path} still forbids the browser option`);
  }
  assert.equal(readFileSync('.claude/skills/promotion-visibility/SKILL.md', 'utf8'), readFileSync(entrypoints[0], 'utf8'));
  const prompt = readFileSync('src/core/task-prompt.ts', 'utf8');
  assert.match(prompt, /ask me with the activity's terms-of-use warning, and use paste unless I choose browser/);
  const install = readFileSync('src/onboarding/install.ts', 'utf8');
  assert.match(install, /Browser automation may violate those services' terms of use/);
  assert.doesNotMatch(install, /browser-driven chat interfaces/);
});

test('AI visibility lists likely-read pages below cited gaps and reports assistant visits only from user-supplied totals', () => {
  const text = readFileSync(resolve(activityDir, 'WORKFLOW.md'), 'utf8');
  for (const rule of [
    '**Likely read:**',
    'never say an assistant read or cited the page',
    'Rank likely-read gaps below them',
    '## Visits from AI assistants',
    'never sign in to their analytics or ask for keys',
    'Take totals only, never visitor-level data',
    'The count is a minimum',
    'Keep it out of the score, and never credit a rise to a particular task',
  ]) assert.ok(text.includes(rule), `procedure lacks: ${rule}`);
  const records = readFileSync(resolve(activityDir, 'RECORDS.md'), 'utf8');
  assert.ok(records.indexOf('## Likely read, not cited') > records.indexOf('## GAPS.md'), 'GAPS.md example lacks likely-read pages');
  assert.match(readFileSync('src/core/task-prompt.ts', 'utf8'), /never sign in to my analytics/);
});
