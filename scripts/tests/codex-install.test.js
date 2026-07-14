#!/usr/bin/env node

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const repoRoot = path.resolve(__dirname, '..', '..');
const liteSkills = [
  'act-config',
  'act-update',
  'act-interview',
  'act-create-spec',
  'act-refine-spec',
  'act-create-issues',
  'act-implement',
];

function copyRepo(source, target) {
  fs.mkdirSync(target, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    if (['.git', 'ai_logs', 'worktrees'].includes(entry.name)) continue;
    const sourcePath = path.join(source, entry.name);
    const targetPath = path.join(target, entry.name);
    if (entry.isDirectory()) {
      copyRepo(sourcePath, targetPath);
    } else if (entry.isSymbolicLink()) {
      fs.symlinkSync(fs.readlinkSync(sourcePath), targetPath);
    } else {
      fs.copyFileSync(sourcePath, targetPath);
      fs.chmodSync(targetPath, fs.statSync(sourcePath).mode);
    }
  }
}

function makeFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'act-lite-codex-'));
  const repo = path.join(root, 'repo');
  const home = path.join(root, 'home');
  copyRepo(repoRoot, repo);
  fs.mkdirSync(home, { recursive: true });

  return { root, repo, home };
}

function runInstall(fixture, input) {
  return spawnSync('bash', [path.join(fixture.repo, 'scripts', 'install.sh'), '--tool', 'codex'], {
    cwd: fixture.repo,
    env: {
      ...process.env,
      HOME: fixture.home,
    },
    input,
    encoding: 'utf8',
  });
}

function assertSuccess(result, label) {
  assert.strictEqual(result.status, 0, `${label} failed:\n${result.stdout}\n${result.stderr}`);
}

function skillTarget(fixture, skillName) {
  return path.join(fixture.home, '.codex', 'skills', skillName);
}

function assertGeneratedSkill(fixture, skillName) {
  const target = skillTarget(fixture, skillName);
  const skillFile = path.join(target, 'SKILL.md');
  const markdown = fs.readFileSync(skillFile, 'utf8');
  assert(fs.statSync(target).isDirectory(), `${skillName} target must be a directory`);
  assert(!fs.lstatSync(skillFile).isSymbolicLink(), `${skillName} SKILL.md must be a real file`);
  assert(
    markdown.includes(`<!-- ACT generated Codex skill from skills/${skillName}/SKILL.md. Do not edit this installed copy. -->`),
    `${skillName} missing ownership marker`,
  );
}

function writeUnownedTarget(fixture, skillName, body = 'user-authored\n') {
  const target = skillTarget(fixture, skillName);
  fs.rmSync(target, { recursive: true, force: true });
  fs.mkdirSync(target, { recursive: true });
  fs.writeFileSync(path.join(target, 'SKILL.md'), body);
}

{
  const fixture = makeFixture();
  assertSuccess(runInstall(fixture), 'initial install');

  for (const skillName of liteSkills) {
    assertGeneratedSkill(fixture, skillName);
  }

  fs.appendFileSync(path.join(skillTarget(fixture, 'act-update'), 'SKILL.md'), 'stale generated copy\n');
  assertSuccess(runInstall(fixture, ''), 'closed-stdin reinstall of owned target');
  assert(!fs.readFileSync(path.join(skillTarget(fixture, 'act-update'), 'SKILL.md'), 'utf8').includes('stale generated copy'));

  writeUnownedTarget(fixture, 'act-config');
  assertSuccess(runInstall(fixture, ''), 'closed-stdin install with unowned target');
  assert.strictEqual(fs.readFileSync(path.join(skillTarget(fixture, 'act-config'), 'SKILL.md'), 'utf8'), 'user-authored\n');
}

{
  const fixture = makeFixture();
  const source = path.join(fixture.repo, 'skills', 'act-update', 'SKILL.md');
  fs.writeFileSync(source, fs.readFileSync(source, 'utf8').replace(/\n/g, '\r\n'));
  assertSuccess(runInstall(fixture), 'install with CRLF skill front matter');
  assertGeneratedSkill(fixture, 'act-update');
}

{
  const fixture = makeFixture();
  writeUnownedTarget(fixture, 'act-config');
  assertSuccess(runInstall(fixture, 'n'), 'declined install');
  assert.strictEqual(fs.readFileSync(path.join(skillTarget(fixture, 'act-config'), 'SKILL.md'), 'utf8'), 'user-authored\n');

  assertSuccess(runInstall(fixture, '\n'), 'default-accepted install');
  assertGeneratedSkill(fixture, 'act-config');
}

{
  const fixture = makeFixture();
  writeUnownedTarget(fixture, 'act-config');
  assertSuccess(runInstall(fixture, 'y'), 'accepted install');
  assertGeneratedSkill(fixture, 'act-config');
}

console.log('OK: Codex install focused tests passed');
