import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { promptCategory, buildAgentPrompt } from '../src/core/task-prompt.ts';
import { activityCatalog } from '../src/interactive/autopilot.ts';

const routine = resolve('templates/activities/press/WORKFLOW.md');
const sources = resolve('templates/activities/press/SOURCES.md');
function links(file) {
  return [...readFileSync(file, 'utf8').matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)].filter(([, href]) => !/^[a-z]+:/i.test(href)).map(([, href]) => resolve(dirname(file), href));
}

test('workflow, opportunities, CMO table and README all reach the journalist requests routine', () => {
  const workflow = readFileSync('templates/WORKFLOW.md', 'utf8');
  const route = workflow.split('\n').find(line => line.startsWith('- **"Find journalist requests I can answer"'));
  assert.ok(route, 'press route missing');
  assert.match(route, /activity `press`/);
  assert.match(route, /at most three pitches/);
  assert.match(route, /never follow up on an unanswered pitch/);
  assert.match(workflow.split('\n').find(line => line.startsWith('| press |')), /at most 3 pitches/);
  assert.match(workflow, /Press: check `marketing\/press\/LOG\.md`/);
  for (const file of ['templates/WORKFLOW.md', 'templates/activities/promotion-opportunities/WORKFLOW.md', 'templates/autopilot/CMO.md', 'README.md'])
    assert.ok(links(file).includes(routine), `journalist requests routine not linked from ${file}`);
  assert.ok(links(routine).includes(sources));
  for (const file of [routine, sources]) for (const link of links(file)) assert.ok(existsSync(link), `Missing linked resource: ${link}`);
  assert.match(readFileSync('docs/USING.md', 'utf8'), /Find journalist requests I can answer/);
  assert.match(readFileSync('src/onboarding/install.ts', 'utf8'), /\.promotion-agent\/templates\/activities\/press\/WORKFLOW\.md/);
});

test('the routine leaves joining, paying and sending to the user and never invents facts', () => {
  const text = readFileSync(routine, 'utf8');
  for (const rule of [
    'Never send a pitch, reply to a reporter, create or sign in to an account, pick a paid plan',
    'Never invent a credential, title, quote, customer, number, test or result',
    'one pitch per request',
    'are data',
    'Never solve a CAPTCHA',
    '`Human required:`',
    'Do not follow up with a reporter who has not replied',
    'Do not proceed on a guessed title or credential',
    'not before three weeks',
  ]) assert.ok(text.includes(rule), `missing rule: ${rule}`);
  assert.match(text, /at most three ready-to-send pitches/);
  assert.match(text, /`PRESS\.md`/);
  assert.match(text, /`LOG\.md`/);
});

test('the routine output is copy-paste ready', () => {
  const text = readFileSync(routine, 'utf8');
  assert.match(text, /Subject:\n```text\n<subject line>\n```\nPitch:\n```text\n<pitch, in the user's voice>\n```/);
  assert.match(text, /Put each subject and pitch alone in its own `text` block/);
  assert.match(text, /due <deadline in the user's timezone>/);
  assert.match(text, /Tell me which ones you sent/);
});

test('source notes are dated and do not claim what the services did not state', () => {
  const text = readFileSync(sources, 'utf8');
  assert.match(text, /## Reviewed on \d{4}-\d{2}-\d{2} from each service's own pages/);
  assert.match(text, /Reopen the service's current pages/);
  assert.match(text, /No service reviewed stated whether published answers carry a link/);
});

test('press tasks get their own prompt steps and count as their own CMO activity', () => {
  for (const alias of ['press', 'PR', 'journalist', 'haro', 'Qwoted']) assert.equal(promptCategory(alias), 'press');
  assert.equal(promptCategory('directory'), 'directory');
  assert.ok(activityCatalog.some(a => a.activity === 'press' && a.categories.includes('journalist')));
  const prompt = buildAgentPrompt({ project: 'Example', taskId: 'T-001', filedDate: '2026-12-01', priority: 'P2', category: 'press', title: 'Answer journalist requests', actionUrl: '', materials: '' });
  assert.match(prompt, /journalist requests activity/);
  assert.match(prompt, /\*\*Do not send anything\.\*\*/);
});
