# pass-time server guide

Server game rules, state and validation notes. Consult the implementation and tests for current behavior; coordinate UI changes with the sibling frontend.

Starter clocks live in `clocks.ts` and are read-only. Custom clocks are stored in
the `passTimeClocks` D1 table; admins add, edit and remove them in the Pass Time
lobby. `/api/pass-time/clocks` only reads: it ignores old starter copies in the
table, and logs and leaves out a custom clock that is invalid.

After each card nobody can play for one second (`PLAY_LOCK_MS`), so two cards
never land at once. A tick then opens the turn and lets autopiloted bots go on.

A loss lists every broken rule. Going over 24 before the last card ends the game
at once and lists only that.

Pass Time pairs players 7–12 with the first six seats. A kick removes only the
targeted seat. If the removed player owned a shared hand and a partner remains,
that partner becomes the new hand owner and retains the existing cards and
Huddle state. Socket disconnects preserve game membership.
