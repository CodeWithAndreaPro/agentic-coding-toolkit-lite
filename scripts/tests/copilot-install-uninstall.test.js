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
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'act-lite-copilot-'));
  const repo = path.join(root, 'repo');
  const home = path.join(root, 'home');
  const copilotHome = path.join(root, 'copilot-home');
  copyRepo(repoRoot, repo);
  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(copilotHome, { recursive: true });

  const skillRoot = path.join(repo, 'skills', 'act-update');
  fs.mkdirSync(path.join(skillRoot, 'references', 'nested'), { recursive: true });
  fs.mkdirSync(path.join(skillRoot, 'assets'), { recursive: true });
  fs.writeFileSync(
    path.join(skillRoot, 'references', 'copilot-extra.md'),
    'Use AskUserQuestion to ask for the missing value.\n',
  );
  fs.writeFileSync(
    path.join(skillRoot, 'references', 'nested', 'note.md'),
    'Use SlashCommand tool: `/act-config`.\n',
  );
  fs.writeFileSync(path.join(skillRoot, 'assets', 'data.txt'), 'asset\n');

  return { root, repo, home, copilotHome };
}

function runScript(fixture, script, input) {
  return spawnSync('bash', [path.join(fixture.repo, 'scripts', script), '--tool', 'copilot'], {
    cwd: fixture.repo,
    env: {
      ...process.env,
      HOME: fixture.home,
      COPILOT_HOME: fixture.copilotHome,
    },
    input,
    encoding: 'utf8',
  });
}

function assertSuccess(result, label) {
  assert.strictEqual(result.status, 0, `${label} failed:\n${result.stdout}\n${result.stderr}`);
}

function skillTarget(fixture, skillName) {
  return path.join(fixture.copilotHome, 'skills', skillName);
}

function assertGeneratedSkill(fixture, skillName) {
  const target = skillTarget(fixture, skillName);
  const skillFile = path.join(target, 'SKILL.md');
  const markdown = fs.readFileSync(skillFile, 'utf8');
  assert(fs.statSync(target).isDirectory(), `${skillName} target must be a directory`);
  assert(!fs.lstatSync(skillFile).isSymbolicLink(), `${skillName} SKILL.md must be a real file`);
  assert(
    markdown.includes(`<!-- ACT generated Copilot skill from skills/${skillName}/SKILL.md. Do not edit this installed copy. -->`),
    `${skillName} missing ownership marker`,
  );
  assert(markdown.includes('<copilot_runtime>'), `${skillName} missing Copilot runtime notice`);
  assert(!markdown.includes('AskUserQuestion'), `${skillName} contains Claude-only AskUserQuestion text`);
}

function writeUnownedTarget(fixture, skillName, body = 'user-authored\n') {
  const target = skillTarget(fixture, skillName);
  fs.rmSync(target, { recursive: true, force: true });
  fs.mkdirSync(target, { recursive: true });
  fs.writeFileSync(path.join(target, 'SKILL.md'), body);
}

{
  const fixture = makeFixture();
  assertSuccess(runScript(fixture, 'install.sh'), 'install');

  for (const skillName of liteSkills) {
    assertGeneratedSkill(fixture, skillName);
  }

  const extraDoc = path.join(skillTarget(fixture, 'act-update'), 'references', 'copilot-extra.md');
  const nestedDoc = path.join(skillTarget(fixture, 'act-update'), 'references', 'nested', 'note.md');
  const asset = path.join(skillTarget(fixture, 'act-update'), 'assets', 'data.txt');
  assert(!fs.lstatSync(extraDoc).isSymbolicLink(), 'nested markdown must be a real file');
  assert(!fs.readFileSync(extraDoc, 'utf8').includes('AskUserQuestion'), 'nested markdown must be rewritten');
  assert(fs.readFileSync(nestedDoc, 'utf8').includes('act-config'), 'nested markdown should keep rewritten skill name');
  assert(!fs.readFileSync(nestedDoc, 'utf8').includes('/act-config'), 'nested markdown must rewrite slash invocation');
  assert(fs.lstatSync(asset).isSymbolicLink(), 'non-markdown auxiliary file must be symlinked');

  fs.appendFileSync(path.join(skillTarget(fixture, 'act-update'), 'SKILL.md'), 'stale generated copy\n');
  assertSuccess(runScript(fixture, 'install.sh', ''), 'closed-stdin reinstall of owned target');
  assert(!fs.readFileSync(path.join(skillTarget(fixture, 'act-update'), 'SKILL.md'), 'utf8').includes('stale generated copy'));

  writeUnownedTarget(fixture, 'act-config');
  assertSuccess(runScript(fixture, 'install.sh', ''), 'closed-stdin install with unowned target');
  assert.strictEqual(fs.readFileSync(path.join(skillTarget(fixture, 'act-config'), 'SKILL.md'), 'utf8'), 'user-authored\n');
}

{
  const fixture = makeFixture();
  writeUnownedTarget(fixture, 'act-config');
  assertSuccess(runScript(fixture, 'install.sh', 'n'), 'declined install');
  assert.strictEqual(fs.readFileSync(path.join(skillTarget(fixture, 'act-config'), 'SKILL.md'), 'utf8'), 'user-authored\n');

  assertSuccess(runScript(fixture, 'install.sh', '\n'), 'default-accepted install');
  assertGeneratedSkill(fixture, 'act-config');
}

{
  const fixture = makeFixture();
  assertSuccess(runScript(fixture, 'install.sh'), 'install before uninstall');
  writeUnownedTarget(fixture, 'act-config');
  assertSuccess(runScript(fixture, 'uninstall.sh'), 'uninstall');

  assert(fs.existsSync(skillTarget(fixture, 'act-config')), 'uninstall must keep unowned same-name skill');
  for (const skillName of liteSkills.filter((name) => name !== 'act-config')) {
    assert(!fs.existsSync(skillTarget(fixture, skillName)), `uninstall must remove generated ${skillName}`);
  }
}

console.log('OK: Copilot install/uninstall focused tests passed');
