# Contributor instructions

- Use one `feature/<kebab-case-name>` branch for all implementation requests
  in a session, in its own git worktree, because several sessions may work at
  once. Before the first edit, create it from `main` without switching the main
  checkout: `git worktree add -b feature/<name> ../worktrees/<name>/voedgoem-server main`.
  Create the sibling frontend worktree next to it, with the same branch name; the
  frontend tests need both. Keep subsequent requests in the same session there.
- Do not edit, switch branches or commit in the main checkout or in another
  session's worktree, unless the user asks for it or your session already has
  unfinished work there.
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

1. Commit only your own session's changes, in your own worktree, with a concise
   message and the co-author trailer your tool requires. Leave changes from other
   sessions alone, even when they are uncommitted.
2. Push your feature branch in each repository you changed.
3. Merge one session at a time, without switching any checkout to `main`. In your
   worktree, run `git fetch origin` and `git merge origin/main`. If that brought
   in new commits, rerun the tests. Then run `git push origin HEAD:main`. If the
   push is rejected, another session merged first: repeat this step. Never force
   the push.
4. Add only a brief Markdown status note listing the change, commits and
   validation; commit and push that documentation only if it is new.
5. Do not deploy, run remote migrations, or amend/rebase existing commits.
6. Bring local `main` up to date: if the main checkout is on `main` and clean, run
   `git merge --ff-only origin/main` there; if it is on another branch, run
   `git fetch origin main:main` instead. Then remove your own worktree with
   `git worktree remove`. Do not force it, and leave other worktrees alone.
