# Agentic Coding Toolkit Lite

[![Docs](https://img.shields.io/badge/Docs-agentictoolkit.dev-blue?logo=readthedocs&logoColor=white)](https://docs.agentictoolkit.dev)

A free, lightweight distribution of the [Agentic Coding Toolkit](https://agentictoolkit.dev/) core workflow for Claude Code, OpenCode, Cursor, Codex, Antigravity, and GitHub Copilot CLI.

## Why This Toolkit?

AI agents can speed up development, but without proper guardrails they produce inconsistent results. ACT Lite provides:

- **Structured workflows** that guide AI from clarifying the request to planning and implementing the work
- **Project setup** for storing planning files consistently in each codebase
- **Cross-tool installation** for common AI coding CLIs and editors

The goal: AI-assisted development with a focus on quality over speed.

## What's Included

ACT Lite contains these core workflow skills:

- `/act-interview`: Resolve intent, terminology, constraints, and key decisions before writing a spec
- `/act-create-spec`: Save the conversation context as a traceable spec and interview ledger
- `/act-refine-spec`: Review a spec for contradictions, gaps, risky assumptions, and codebase misalignment
- `/act-create-issues`: Decompose an approved spec into independently executable implementation tasks
- `/act-implement`: Implement an approved task or small spec, with tests and verification

ACT Pro also includes Flutter skills, Git automation skills, agents, hooks, setup recipes, migration tools, and testing workflows. See the official [Agentic Coding Toolkit](https://agentictoolkit.dev/) for more details.

## Documentation

For detailed documentation, see the docs site:

### [https://docs.agentictoolkit.dev](https://docs.agentictoolkit.dev)

## Installation

### 1. Clone Once

```bash
git clone https://github.com/CodeWithAndreaPro/agentic-coding-toolkit-lite.git ~/.agentic-coding-toolkit-lite
```

### 2. Install For Your CLI

Run the relevant command:

```bash
cd ~/.agentic-coding-toolkit-lite && ./scripts/install.sh --tool claude
cd ~/.agentic-coding-toolkit-lite && ./scripts/install.sh --tool opencode
cd ~/.agentic-coding-toolkit-lite && ./scripts/install.sh --tool cursor
cd ~/.agentic-coding-toolkit-lite && ./scripts/install.sh --tool codex
cd ~/.agentic-coding-toolkit-lite && ./scripts/install.sh --tool antigravity
cd ~/.agentic-coding-toolkit-lite && ./scripts/install.sh --tool copilot
```

#### Claude Code: Custom Config Directory

For a separate Claude Code config, pass the Claude-only config directory:

```bash
cd ~/.agentic-coding-toolkit-lite && ./scripts/install.sh --tool claude --config-dir ~/.claude-work
```

You can also use Claude Code's `CLAUDE_CONFIG_DIR` environment variable:

```bash
CLAUDE_CONFIG_DIR=~/.claude-work ./scripts/install.sh --tool claude
```

Claude config precedence is `--config-dir` first, then `CLAUDE_CONFIG_DIR`, then `~/.claude`.

### 3. Verify Install

Within a CLI/agent session, run one of the installed ACT skills, for example:

```text
/act-config
```

In Codex, use `/skills` to discover ACT skills, or mention a skill directly where supported, for example: `$act-create-issues`.

### What Gets Installed Where

| CLI | Install location | Includes |
|-----|------------------|----------|
| Claude Code | `~/.claude/`, or the resolved Claude config directory | Lite skills |
| OpenCode | `~/.config/opencode/` | Lite skills |
| Cursor | `~/.cursor/plugins/local/agentic-coding-toolkit` | local plugin plus Lite skills |
| Codex | `~/.codex/skills/` | generated Codex-compatible Lite skill copies |
| Antigravity / Gemini CLI | `~/.gemini/skills/` | Lite skills for Antigravity and compatible Gemini CLI auth modes |
| GitHub Copilot CLI | `~/.copilot/skills/`, or `$COPILOT_HOME/skills` | generated Copilot-compatible Lite skill copies |

The installer also saves ACT settings to `~/.config/agentic-coding-toolkit/act-settings.json`.

Managed settings keys:

- `enableLogging`: shared ACT setting preserved for compatibility
- `toolkitPath`: path to this ACT Lite checkout, so installed skills can find their scripts

If you move or reclone the toolkit to a different path, rerun `./scripts/install.sh --tool <toolname>` for each CLI so `toolkitPath` is refreshed. For custom Claude configs, rerun install with the same `--config-dir` or `CLAUDE_CONFIG_DIR` value you used originally.

## Updating

### 1. Update Toolkit Repository

Within a Claude/OpenCode/Cursor session, run:

```text
/act-update
```

### 2. Refresh Your CLI Install

`/act-update` does not run installer scripts automatically, so rerun install for each CLI to apply installer updates.

If you use multiple CLIs, run each relevant command:

```bash
cd ~/.agentic-coding-toolkit-lite && ./scripts/install.sh --tool claude
cd ~/.agentic-coding-toolkit-lite && ./scripts/install.sh --tool opencode
cd ~/.agentic-coding-toolkit-lite && ./scripts/install.sh --tool cursor
cd ~/.agentic-coding-toolkit-lite && ./scripts/install.sh --tool codex
cd ~/.agentic-coding-toolkit-lite && ./scripts/install.sh --tool antigravity
cd ~/.agentic-coding-toolkit-lite && ./scripts/install.sh --tool copilot
```

For GitHub Copilot CLI, run `/skills reload` after reinstalling, or restart Copilot if reload is unavailable.

### 3. Restart And Verify

Restart your CLI/editor session, then verify an ACT Lite skill is available:

```text
/act-config
```

## Uninstalling

If you use multiple CLIs, run each relevant command:

```bash
cd ~/.agentic-coding-toolkit-lite && ./scripts/uninstall.sh --tool claude
cd ~/.agentic-coding-toolkit-lite && ./scripts/uninstall.sh --tool opencode
cd ~/.agentic-coding-toolkit-lite && ./scripts/uninstall.sh --tool cursor
cd ~/.agentic-coding-toolkit-lite && ./scripts/uninstall.sh --tool codex
cd ~/.agentic-coding-toolkit-lite && ./scripts/uninstall.sh --tool antigravity
cd ~/.agentic-coding-toolkit-lite && ./scripts/uninstall.sh --tool copilot
```

## Workflow Overview

The toolkit follows a structured development flow built around direct workflow skills. Run `/act-config` once per project before creating planning files.

- Claude Code: invoke `/act-*` workflow skills directly
- Cursor: invoke `/act-*` workflow skills directly
- OpenCode: use `/skills` to discover and run the same workflow skills
- Codex: use `/skills` to discover ACT skills, or mention a skill such as `$act-create-spec` where supported
- GitHub Copilot CLI: use `/skills` to discover and run the same workflow skills

```
/act-interview "add user authentication"
↓ Resolves intent, constraints, assumptions, and decision dependencies

/act-create-spec
↓ Creates a Spec with traceable requirements

/act-refine-spec ai_specs/0001-auth/spec.md  (optional)
↓ Reviews the Spec for contradictions, gaps, wrong assumptions, and codebase misalignment

/act-create-issues ai_specs/0001-auth/spec.md
↓ Creates approved Work Item files that can be executed independently

/act-implement ai_specs/0001-auth/work-items/01-auth.md
↓ Implements one Work Item or a small Spec
```

Each stage produces files that inform the next, reducing ambiguity and rework.

## Requirements

- [Claude Code](https://claude.ai/code), [OpenCode](https://opencode.ai/docs/), [Codex CLI](https://developers.openai.com/codex/cli), [Cursor](https://cursor.com/), [Antigravity](https://antigravity.google/), or GitHub Copilot CLI `>= 1.0.63`
- [Node.js](https://nodejs.org/) (used by the installer for shared settings and Codex skill generation)
- Git

GitHub Copilot CLI `>= 1.0.63` is the supported Copilot version because ACT Lite assumes skill discovery and relative-path behavior are reliable on supported versions. The installer does not check the Copilot binary or enforce this version.

## License

ACT Lite is released under the [MIT License](LICENSE.md).
