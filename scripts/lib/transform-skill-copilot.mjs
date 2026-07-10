import {
  splitFrontMatter,
  transformFrontMatter,
  transformSkill,
  validateTransformedSkill,
  rewriteRuntimeReferences,
} from './transform-skill-common.mjs';

const unsupportedFrontMatterKeys = new Set(['tools', 'allowed-tools', 'argument-hint']);
const copilotRuntimeNotice = [
  '<copilot_runtime>',
  'When this skill says to ask the user directly, print the question or options in normal assistant output and stop. Do not continue the workflow, infer an answer, select an option, or create/update files until the user replies.',
  '</copilot_runtime>',
  '',
].join('\n');
const forbiddenOutputPatterns = [
  /AskUserQuestion/,
  /SlashCommand/,
  /Task tool/,
  /Use Task/,
  /Task subagent/,
  /(^|[^A-Za-z0-9_])Task [A-Za-z][A-Za-z0-9_-]*\(/m,
  /Edit tool/,
  /Write tool/,
  /TodoWrite/,
];
const actSlashInvocationPattern = /(^|[^A-Za-z0-9_./~-])[/$]act-[A-Za-z0-9_-]+/;

export { splitFrontMatter };

export function transformFrontMatterForCopilot(frontMatter, options = {}) {
  const sourcePath = options.sourcePath ?? '<memory>';
  return transformFrontMatter(frontMatter, { sourcePath, unsupportedFrontMatterKeys });
}

export function rewriteCopilotRuntimeReferences(body) {
  return rewriteRuntimeReferences(body, rewriteLineForCopilot);
}

export function validateCopilotSkill(markdown, options = {}) {
  const sourcePath = options.sourcePath ?? '<memory>';
  return validateTransformedSkill(markdown, {
    sourcePath,
    toolName: 'Copilot',
    unsupportedFrontMatterKeys,
    forbiddenOutputPatterns,
    actSlashInvocationPattern,
  });
}

export function transformSkillForCopilot(markdown, options = {}) {
  const sourcePath = options.sourcePath ?? '<memory>';
  const includeGeneratedMarker = options.includeGeneratedMarker ?? true;
  return transformSkill(markdown, {
    sourcePath,
    includeGeneratedMarker,
    toolName: 'Copilot',
    runtimeNotice: copilotRuntimeNotice,
    unsupportedFrontMatterKeys,
    rewriteLine: rewriteLineForCopilot,
  });
}

function rewriteLineForCopilot(line) {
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

  rewritten = rewritten.replace(/Use Task subagents/g, 'Delegate to Copilot custom agents');
  rewritten = rewritten.replace(/Task subagents/g, 'Copilot custom agents');
  rewritten = rewritten.replace(/Use the Task tool/g, 'Delegate to a Copilot custom agent');
  rewritten = rewritten.replace(
    /^([ \t]*- )Task ([A-Za-z0-9_-]+)\(([^)]*)\)/,
    "$1delegate to the *$2* custom agent, or do the research inline if delegation isn't available",
  );
  rewritten = rewritten.replace(
    /Task\(description=[^)]+\)/g,
    "Delegate to the requested Copilot custom agent with the described prompt, or do the research inline if delegation isn't available.",
  );
  rewritten = rewritten.replace(/Task tool/g, 'Copilot custom agent workflow');

  rewritten = rewritten.replace(/use SlashCommand tool: `([^`]*)`/g, (_match, invocation) => rewriteActSlashInvocationsVerb(invocation));
  rewritten = rewritten.replace(/Use SlashCommand tool: `([^`]*)`/g, (_match, invocation) => capitalizeFirst(rewriteActSlashInvocationsVerb(invocation)));
  rewritten = rewritten.replace(/SlashCommand tool/g, 'Copilot skill invocation');
  rewritten = rewritten.replace(/SlashCommand:/g, 'Copilot skill invocation:');
  rewritten = rewriteActSlashInvocationsBare(rewritten);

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

function rewriteActSlashInvocationsVerb(value) {
  return value.replace(/(^|[^A-Za-z0-9_./~-])[/$]act-([A-Za-z0-9_-]+)/g, '$1use the *act-$2* skill');
}

function rewriteActSlashInvocationsBare(value) {
  return value.replace(/(^|[^A-Za-z0-9_./~-])[/$]act-([A-Za-z0-9_-]+)/g, '$1act-$2');
}

function capitalizeFirst(value) {
  return value.length > 0 ? `${value[0].toUpperCase()}${value.slice(1)}` : value;
}
