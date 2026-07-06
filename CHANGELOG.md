# Changelog

All notable changes to the Agentic Coding Toolkit will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
