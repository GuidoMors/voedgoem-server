# pass-time server guide

Server game rules, state and validation notes. Consult the implementation and tests for current behavior; coordinate UI changes with the sibling frontend.

Pass Time's starter and custom clock catalog is stored in the `passTimeClocks` D1 table. The first request to `/api/pass-time/clocks` seeds any missing starter clocks; admins can edit, add, and remove catalog clocks in the Pass Time lobby.

Pass Time pairs players 7–12 with the first six seats. A kick removes only the
targeted seat. If the removed player owned a shared hand and a partner remains,
that partner becomes the new hand owner and retains the existing cards and
Huddle state. Socket disconnects preserve game membership.
