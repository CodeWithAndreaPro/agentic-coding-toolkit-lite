import {
  splitFrontMatter,
  transformFrontMatter,
  transformSkill,
  validateTransformedSkill,
  rewriteRuntimeReferences,
} from './transform-skill-common.mjs';

const unsupportedFrontMatterKeys = new Set(['tools', 'allowed-tools']);
const codexRuntimeNotice = [
  '<codex_runtime>',
  'When this skill says to ask the user directly, print the question or options in normal assistant output and stop. Do not continue the workflow, infer an answer, select an option, or create/update files until the user replies.',
  '</codex_runtime>',
  '',
].join('\n');
const forbiddenOutputPatterns = [
  /AskUserQuestion/,
  /SlashCommand/,
  /Task tool/,
  /Use Task/,
  /Edit tool/,
  /Write tool/,
  /TodoWrite/,
];
const actSlashInvocationPattern = /(^|[^A-Za-z0-9_./~-])\/act-[A-Za-z0-9_-]+/;

export { splitFrontMatter };

export function transformFrontMatterForCodex(frontMatter, options = {}) {
  const sourcePath = options.sourcePath ?? '<memory>';
  return transformFrontMatter(frontMatter, { sourcePath, unsupportedFrontMatterKeys });
}

export function rewriteCodexRuntimeReferences(body) {
  return rewriteRuntimeReferences(body, rewriteLineForCodex);
}

export function validateCodexSkill(markdown, options = {}) {
  const sourcePath = options.sourcePath ?? '<memory>';
  return validateTransformedSkill(markdown, {
    sourcePath,
    toolName: 'Codex',
    unsupportedFrontMatterKeys,
    forbiddenOutputPatterns,
    actSlashInvocationPattern,
  });
}

export function transformSkillForCodex(markdown, options = {}) {
  const sourcePath = options.sourcePath ?? '<memory>';
  const includeGeneratedMarker = options.includeGeneratedMarker ?? true;
  return transformSkill(markdown, {
    sourcePath,
    includeGeneratedMarker,
    toolName: 'Codex',
    runtimeNotice: codexRuntimeNotice,
    unsupportedFrontMatterKeys,
    rewriteLine: rewriteLineForCodex,
  });
}

function rewriteLineForCodex(line) {
  let rewritten = line;

  rewritten = rewritten.replace(/Use AskUserQuestion:/g, 'Ask the user directly:');
  rewritten = rewritten.replace(/use AskUserQuestion:/g, 'ask the user directly:');
  rewritten = rewritten.replace(/Then use AskUserQuestion\./g, 'Then ask the user directly.');
  rewritten = rewritten.replace(/Use AskUserQuestion to ask/g, 'Ask the user directly');
  rewritten = rewritten.replace(/use AskUserQuestion to ask/g, 'ask the user directly');
  rewritten = rewritten.replace(/Do not call AskUserQuestion/g, 'Do not ask follow-up questions');
  rewritten = rewritten.replace(/before any AskUserQuestion call/g, 'before asking any follow-up question');
  rewritten = rewritten.replace(/AskUserQuestion answer/g, 'user answer');
  rewritten = rewritten.replace(/AskUserQuestion/g, 'direct user question');

  rewritten = rewritten.replace(/Use Task subagents/g, 'Spawn Codex subagents');
  rewritten = rewritten.replace(/Task subagents/g, 'Codex subagents');
  rewritten = rewritten.replace(/Use the Task tool/g, 'Spawn Codex subagents');
  rewritten = rewritten.replace(/^([ \t]*- )Task ([A-Za-z0-9_-]+)\(([^)]*)\)/, '$1Spawn the $2 Codex custom agent with $3');
  rewritten = rewritten.replace(/Task\(description=[^)]+\)/g, 'Spawn the requested Codex custom agent with the described prompt.');
  rewritten = rewritten.replace(/Task tool/g, 'Codex subagent workflow');

  rewritten = rewritten.replace(/use SlashCommand tool: `([^`]*)`/g, (_match, invocation) => `invoke \`${rewriteActSlashInvocations(invocation)}\``);
  rewritten = rewritten.replace(/Use SlashCommand tool: `([^`]*)`/g, (_match, invocation) => `Invoke \`${rewriteActSlashInvocations(invocation)}\``);
  rewritten = rewritten.replace(/SlashCommand tool/g, 'Codex skill invocation');
  rewritten = rewritten.replace(/SlashCommand:/g, 'Codex skill invocation:');
  rewritten = rewriteActSlashInvocations(rewritten);

  rewritten = rewritten.replace(/Use Write tool to save the spec:/g, 'Create or update the spec file:');
  rewritten = rewritten.replace(/Use Write tool to save the plan\./g, 'Create or update the plan file.');
  rewritten = rewritten.replace(/Write tool/g, 'file update');
  rewritten = rewritten.replace(/Do not use the Edit tool/g, 'Do not edit files');
  rewritten = rewritten.replace(/Before using Edit/g, 'Before editing files');
  rewritten = rewritten.replace(/Apply edits using the Edit tool/g, 'Apply targeted edits');
  rewritten = rewritten.replace(/using the Edit tool/g, 'editing files');
  rewritten = rewritten.replace(/Edit tool/g, 'file editing');
  rewritten = rewritten.replace(/TodoWrite/g, 'a concise task list');

  return rewritten;
}

function rewriteActSlashInvocations(value) {
  return value.replace(/(^|[^A-Za-z0-9_./~-])\/act-([A-Za-z0-9_-]+)/g, '$1$act-$2');
}
