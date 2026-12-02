import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

// Mechanical checks from docs/maintainers/SKILL-QUALITY.md.
const skillRoots = ['.agents/skills', '.claude/skills', 'skills'];

function walk(dir, keep) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) { if (entry.name !== 'node_modules') out.push(...walk(path, keep)); }
    else if (keep(entry.name)) out.push(path);
  }
  return out;
}
const skills = skillRoots.flatMap(root => readdirSync(root).filter(name => statSync(join(root, name)).isDirectory()).map(name => ({ name, dir: join(root, name), file: join(root, name, 'SKILL.md') })));
const guides = walk('templates', name => name.endsWith('.md'));
const lines = text => text.split('\n').length;
function relativeLinks(file) {
  const text = readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '');
  return [...text.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)].map(([, href]) => href).filter(href => !/^[a-z]+:/i.test(href));
}

test('every skill has Agent Skills frontmatter with a matching name and a short one-line description', () => {
  assert.ok(skills.length > 10, 'no skills found');
  for (const { name, file } of skills) {
    assert.ok(existsSync(file), `${file} missing`);
    const front = /^---\n([\s\S]*?)\n---\n/.exec(readFileSync(file, 'utf8'));
    assert.ok(front, `${file}: no frontmatter`);
    const field = key => new RegExp(`^${key}: (.+)$`, 'm').exec(front[1])?.[1];
    assert.equal(field('name'), name, `${file}: name must match the folder`);
    assert.match(name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${file}: name format`);
    assert.ok(name.length <= 64, `${file}: name too long`);
    const description = field('description');
    assert.ok(description, `${file}: description missing`);
    assert.ok(description.length <= 1024, `${file}: description is ${description.length} characters, over 1024`);
  }
});

test('skill bodies and workflow guides stay under 500 lines', () => {
  for (const file of [...skills.map(s => s.file), ...guides]) {
    const count = lines(readFileSync(file, 'utf8'));
    assert.ok(count <= 500, `${file} has ${count} lines; move detail into a linked file`);
  }
});

test('relative links in skills and guides resolve', () => {
  for (const file of [...skills.map(s => s.file), ...guides])
    for (const href of relativeLinks(file)) assert.ok(existsSync(resolve(dirname(file), href)), `${file}: ${href}`);
});

test('no skill installs a tool server', () => {
  for (const { dir } of skills) assert.deepEqual(walk(dir, name => name === '.mcp.json'), [], `${dir} ships an .mcp.json`);
});
