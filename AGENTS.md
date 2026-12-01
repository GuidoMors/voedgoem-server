# Contributor instructions

- When a user starts a session with a new implementation request, create a new
  `feature/<kebab-case-name>` branch before editing files. Start it from `main`
  only when the worktree is clean and `main` is the current branch or can be
  checked out safely. If coordinated frontend work is needed, use the same branch
  name in both repositories. Do not reuse an existing feature branch unless the
  user explicitly asks to continue that change.
- Read [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) and the relevant [requirements](./REQUIREMENTS.md) before implementation.
- Read the affected game's guide, if present, and keep game-specific technical documentation in its `src/games/<id>/` folder.
- When adding a game, complete the cross-repository [new-game checklist](../voedgoem/README.md#adding-a-game): discover and apply its favicon, theme its hub bar and statistics tab/modal, register statistics, and verify its results path.
- AI assistants should feel free to start local frontend and backend services for testing changes.
- The game registry is generated. Follow [README.md](./README.md), not historical instructions to edit a shared registry manually.
- Keep server validation, per-viewer hidden information, read-only display accounts, and exclusion of bot results intact.
- Preserve unrelated work. Use additive migrations; a request for local migration does not authorize remote changes. Do not commit or deploy without explicit approval.
