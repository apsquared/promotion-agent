import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const workflow = readFileSync('templates/WORKFLOW.md', 'utf8');
const section = workflow.slice(workflow.indexOf('## Report papercuts'));

test('the shared workflow defines where and how agents file papercuts', () => {
  assert.ok(workflow.includes('## Report papercuts'), 'papercut section missing');
  assert.match(section, /`~\/\.local\/share\/promotion-agent\/papercuts\.md`/);
  for (const field of ['- Where:', '- Tried:', '- Expected:', '- Happened:', '- Workaround:', '- Fix:', '- Status: open'])
    assert.ok(section.includes(field), `entry format lacks ${field}`);
  assert.match(section, /`Seen again:` line/);
  assert.match(section, /try its recorded workaround/);
  assert.match(section, /Keep product secrets, customer details, credentials, personal data and draft copy out of it/);
  assert.match(section, /A problem with the product, a site or the marketing itself is a task, not a papercut/);
  assert.match(section, /still finish, hand off or fail the task honestly/);
});

test('runner, work summary, privacy notes and maintainer guide all use the papercut rule', () => {
  for (const file of ['templates/autopilot/RUNNER.md', 'templates/autopilot/SUMMARY.md', 'docs/maintainers/SKILL-QUALITY.md'])
    assert.match(readFileSync(file, 'utf8'), /WORKFLOW\.md#report-papercuts/, file);
  assert.match(readFileSync('templates/autopilot/SUMMARY.md', 'utf8'), /\*\*Papercuts:\*\*/);
  assert.match(readFileSync('docs/PRIVACY.md', 'utf8'), /`papercuts\.md` next to the local portfolio registry/);
  const guide = readFileSync('docs/maintainers/SKILL-QUALITY.md', 'utf8');
  assert.match(guide, /Never copy entries' product details/);
  assert.match(guide, /Run the old text twice/);
  assert.match(guide, /`tests\/skill-lint\.test\.mjs`/);
});
