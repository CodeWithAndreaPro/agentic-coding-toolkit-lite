export function splitFrontMatter(markdown, sourcePath = '<memory>') {
  // Accept Windows checkouts that convert Markdown to CRLF.
  // See https://github.com/CodeWithAndreaPro/agentic-coding-toolkit/issues/89
  // and https://github.com/CodeWithAndreaPro/agentic-coding-toolkit/issues/90.
  markdown = markdown.replace(/\r\n/g, '\n');

  if (!markdown.startsWith('---\n')) {
    throw new Error(`skill missing front-matter: ${sourcePath}`);
  }

  const endIndex = markdown.indexOf('\n---\n', 4);
  if (endIndex === -1) {
    throw new Error(`skill missing closing front-matter delimiter: ${sourcePath}`);
  }

  return {
    frontMatter: markdown.slice(4, endIndex),
    body: markdown.slice(endIndex + '\n---\n'.length),
  };
}

export function collectFrontMatterBlocks(frontMatter, sourcePath) {
  const lines = frontMatter.split('\n');
  const blocks = [];
  let currentBlock = null;

  for (const line of lines) {
    const match = line.match(/^([A-Za-z0-9_-]+):/);
    if (match) {
      if (currentBlock) {
        blocks.push(currentBlock);
      }
      currentBlock = {
        key: match[1],
        lines: [line],
      };
      continue;
    }

    if (!currentBlock) {
      throw new Error(`unsupported front-matter format before first top-level key: ${sourcePath}`);
    }

    currentBlock.lines.push(line);
  }

  if (currentBlock) {
    blocks.push(currentBlock);
  }

  return blocks;
}

export function transformFrontMatter(frontMatter, { sourcePath = '<memory>', unsupportedFrontMatterKeys }) {
  const blocks = collectFrontMatterBlocks(frontMatter, sourcePath);
  const keys = new Set(blocks.map((block) => block.key));

  for (const requiredKey of ['name', 'description']) {
    if (!keys.has(requiredKey)) {
      throw new Error(`skill missing ${requiredKey}: ${sourcePath}`);
    }
  }

  return blocks
    .filter((block) => !unsupportedFrontMatterKeys.has(block.key))
    .map((block) => block.lines.join('\n'))
    .join('\n');
}

export function rewriteRuntimeReferences(body, rewriteLine) {
  return body
    .split('\n')
    .map((line) => rewriteLine(line))
    .join('\n');
}

export function validateTransformedSkill(markdown, options) {
  const {
    sourcePath = '<memory>',
    toolName,
    unsupportedFrontMatterKeys,
    forbiddenOutputPatterns,
    actSlashInvocationPattern,
  } = options;
  const errors = [];

  try {
    const frontMatter = splitFrontMatter(markdown, sourcePath).frontMatter;
    const blocks = collectFrontMatterBlocks(frontMatter, sourcePath);
    const keys = new Set(blocks.map((block) => block.key));
    for (const requiredKey of ['name', 'description']) {
      if (!keys.has(requiredKey)) {
        errors.push(`generated ${toolName} skill missing ${requiredKey} frontmatter`);
      }
    }
    for (const unsupportedKey of unsupportedFrontMatterKeys) {
      if (keys.has(unsupportedKey)) {
        errors.push(`generated ${toolName} skill contains unsupported frontmatter: ${unsupportedKey}`);
      }
    }
  } catch (error) {
    errors.push(error.message);
  }

  for (const pattern of forbiddenOutputPatterns) {
    if (pattern.test(markdown)) {
      errors.push(`generated ${toolName} skill contains forbidden pattern: ${pattern.source}`);
    }
  }

  if (actSlashInvocationPattern.test(markdown)) {
    errors.push(`generated ${toolName} skill contains forbidden ACT slash invocation`);
  }

  return errors;
}

export function transformSkill(markdown, options) {
  const {
    sourcePath = '<memory>',
    includeGeneratedMarker = true,
    toolName,
    runtimeNotice,
    unsupportedFrontMatterKeys,
    rewriteLine,
  } = options;
  const { frontMatter, body } = splitFrontMatter(markdown, sourcePath);
  const transformedFrontMatter = transformFrontMatter(frontMatter, { sourcePath, unsupportedFrontMatterKeys });
  const transformedBody = rewriteRuntimeReferences(body, rewriteLine);
  const marker = includeGeneratedMarker
    ? `<!-- ACT generated ${toolName} skill from ${sourcePath}. Do not edit this installed copy. -->\n\n`
    : '';
  const output = `---\n${transformedFrontMatter}\n---\n${marker}${runtimeNotice}${transformedBody}`;
  return output.endsWith('\n') ? output : `${output}\n`;
}
