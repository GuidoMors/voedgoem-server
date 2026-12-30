# Contributor instructions

- Work directly on `main` in the main checkout. Do not create branches or
  worktrees, and assume no other session is working here. The only exception is
  when the user says that you are a secondary session: then work in your own
  worktree, as described in `CLAUDE.md` in the folder above this repository.
- Preserve uncommitted changes that you did not make.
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

1. Commit your session's changes on `main` in each repository you changed, with a
   concise message and the co-author trailer your tool requires. If there are
   uncommitted changes that are not yours, leave them out and tell the user.
2. Add only a brief Markdown status note listing the change, commits and
   validation; commit that documentation only if it is new.
3. Run `git push origin main`. If the push is rejected, run `git fetch origin`
   and `git merge origin/main`, rerun the tests, and push again. Never force the
   push. Pushing the frontend publishes it to voedgoem.app.
4. Do not deploy, run remote migrations, or amend/rebase existing commits.

A secondary session follows "Secondary sessions" in `CLAUDE.md` instead.
