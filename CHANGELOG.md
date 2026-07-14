# Changelog

All notable changes to the Agentic Coding Toolkit will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.6] - 2026-07-14

### Fixed
- Fixed Windows installs from CRLF checkouts so valid skill front matter is accepted when generating Codex and Copilot skills (fixes #89 and #90).

## [1.0.5] - 2026-07-13

### Fixed
- Corrected `act-refine-spec` sequencing so the report is always shown before the approval gate (fixes #83).
- Improved `act-refine-spec` reporting format to be more readable (fixes #86).

## [1.0.4] - 2026-07-10

### Added
- Added GitHub Copilot CLI support for installing and managing ACT Lite skills.
- Documented Copilot support in the README.

### Fixed
- Preserved existing unowned Codex skills when installing or updating ACT Lite.
- Preserved existing unowned Copilot skills when installing or updating ACT Lite.
- Allowed pending Cursor release metadata during release checks.

### Removed
- Removed the outdated GitHub Copilot CLI `>= 1.0.63` requirement.

## [1.0.3] - 2026-07-09

### Changed
- Removed stale `$ARGUMENTS` placeholders from workflow skills that ask for missing inputs directly.
- Clarified that `act-implement` should mark acceptance criteria complete regardless of workflow storage location.
- Added explicit approval gating to `act-interview` so planning does not proceed before the user gives the go-ahead.

## [1.0.1] - 2026-07-06

This first public release introduces the **ACT core workflow**:

```
Interview -> Create Spec -> Refine Spec -> Create Work Items -> Implement
```

Config:

- `act-config` - Configure ACT workflow storage and settings.

Core skills:

- `act-interview` - Interview the user to create a Spec. 
- `act-create-spec` - Create and save a Spec from current conversation context.
- `act-refine-spec` - Review a Spec for contradictions, gaps, wrong assumptions, and codebase misalignment.
- `act-create-issues` - Turn a Spec into independently executable Work Items after user approval.
- `act-implement` - Implement a Work Item or Spec.

Update:

- `/act-update`: Check for updates and install with changelog preview.
