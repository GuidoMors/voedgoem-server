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
- Theme the top Chat tab and Chat modal for every new game in the frontend game stylesheet and verify them in the browser.
- Keep the top-left `voedgoem` brand in the shared `'Press Start 2P', 'Courier New', monospace` font; games may change only its color.
- Lobby player bars must use the frontend's shared `Person` component with `isYou` and `disconnected`; no separate lobby You/Connected/Offline/Waiting player pills.
- Statistics game selection must remain one shared dropdown, not per-game buttons.
- The shared test-bot panel must start collapsed and remain controlled by the frontend lobby, not by each game module.
- AI assistants should feel free to start local frontend and backend services for testing changes.
- The game registry is generated. Follow [README.md](./README.md), not historical instructions to edit a shared registry manually.
- Keep server validation, per-viewer hidden information, read-only display accounts, and exclusion of bot results intact.
- Preserve unrelated work. Use additive migrations; a request for local migration does not authorize remote changes. Do not commit or deploy without explicit approval.

## Fast close-session procedure

Only run this after the user explicitly says to close, commit, push, merge,
or release the session. Do not investigate branch history or re-run broad
validation unless the close operation reports a conflict or failure.

1. Commit every currently dirty feature worktree with a concise message and
   the required Copilot co-author trailer.
2. Push the current feature branch.
3. Switch to `main`, fast-forward or merge the pushed feature branch once,
   push `main`, and return to a clean worktree.
4. Add only a brief Markdown status note listing the change, commits and
   validation; commit and push that documentation only if it is new.
5. Do not deploy, run remote migrations, or amend/rebase existing commits.
