# werewolves server guide

Server game rules, state and validation notes. Consult the implementation and tests for current behavior; coordinate UI changes with the sibling frontend.

The Werewolves Village seats list is the seating order. In the pregame lobby a seat's `order` is its place around the village, from 0 to the number of seats, so free places can lie between players. `move_seat` with a `place` moves the sender there; the lobby host and the GM can add a `userId` to move someone else. If the place is taken, its player and the ones next to them move up by one until the first free place, the shortest way around towards the place that was left. `join` takes the first free place, or the `place` it asks for. When there are too few seats for the places in use, everyone moves up in the same order. Each move saves immediately for everyone.

The role pool can be larger than the village: up to 100 roles (`MAX_ROLE_POOL`). There is one seat per role, but never more than 20 participants including the GM (`villageSeats`, `villageCapacity` in the snapshot). Roles that are not dealt stay out of the game.

During an active Werewolves game, the lobby host can use **Exit game** in Host controls. After confirmation, everyone returns to the pregame lobby as spectators; the match and GM assignment are cleared, game settings are preserved, and no match result is recorded.

After a finished match, **Return to lobby** preserves the village seating order and GM assignment from the match, clears all match roles and state, and keeps the players seated for the next setup.

During mayor nominations, exactly one candidate is elected mayor immediately and the speeches and election steps are skipped. With zero or multiple candidates, the normal mayor election flow remains in place.

Every eligible player defaults to **No** in mayor nominations. Players and the
GM can change those choices before confirmation; untouched defaults count as
No and are included in the confirmed step history.

Werewolves GM recording controls show each player's options as a row of buttons beside their name, including individual Werewolf choices. Players use the same option buttons on their own devices. Their recorded selection is highlighted; unanswered questions have no selected option. Clicking another option changes it immediately. Multi-target and potion actions are recorded once all required selections are complete. The GM still confirms the step separately. Town names remain text inputs, and secret role icons in target buttons remain GM-only.

A live summary beside **Confirm step and continue** shows the recorded choices or step being confirmed, including the agreed Werewolf target, passes, votes, potion targets, and private results. Missing votes or pack disagreements are shown rather than implying an outcome is ready.

GM-recorded individual choices are reflected on the acting player's device, and player changes are reflected in the GM controls. These selections remain private to the actor and GM; town-name updates synchronize without recreating the text field.

The GM can browse previously confirmed steps with **Previous step**, **Next step**, and **Return to current step**. While browsing a replayable historical choice, the GM can replace it and replay later confirmed steps from that point. Replay removes effects that came from the old choice and does not carry an old date-specific effect into a later day. Private acknowledgement, pretend and determined lynch steps are not replayable. Steps confirmed before history recording was introduced are not available.

After each Sniffer check, a separate result step privately shows the discovered role on the Sniffer's device and in the GM controls. The result must be marked **Seen it** before the GM can continue. First-night Werewolf checks still show thumbs-down, followed by another check after acknowledgement.

After each Seer check, a separate private result step shows the discovered role (or the existing thumbs-down result for roles hidden from the Seer). Seer and Sniffer result steps have synchronized **Seen it** / **Not yet** buttons that either the player or GM can change. Both steps require **Seen it** before continuing. Other players cannot see the result.

The Guard and Little Girl also receive separate private result steps with the same shared acknowledgement buttons, requiring **Seen it** before continuing. The Guard sees the dog's thumbs-up/down result. The Little Girl sees whether the checked player visited and their recorded destinations from this night, not earlier nights. Older games without recorded destinations explicitly show that the destination was not recorded.

During Werewolf target selection, participating living Werewolves see each other's secret role icons beneath their names in the village circle. This includes a converted Wolfchild, excludes absent players, and ends when the step changes; other players and spectators do not receive these roles.

Werewolves cannot select a Werewolf-aligned attack target, including themselves or a converted Wolfchild. A Wolfchild whose chosen player is still alive remains a valid Villager target and does not participate in pack selection.

The Throatcutter can silence only active Villager-aligned targets, including an unconverted Wolfchild, never Werewolves or neutrals. Eligible choices are shared privately with the Throatcutter and GM; player selections, GM choices, and final confirmation all enforce this restriction. Passing remains allowed.

After a Throatcutter uses their ability, a separate private acknowledgement step tells only the target that their throat was cut. The GM and target can confirm the acknowledgement, like other private result steps. The target and Throatcutter can also see the private information on their devices when secret information is turned on; the GM always sees it. It is never included in public steps, village events, display snapshots, or public town markers. Passing or an undrafted Throatcutter causes no private result or marker.

Visible role badges below village avatars use team colors: grey for the Fool, yellow for Villagers, and red for Werewolves. The Wolfchild's badge is yellow while their chosen player lives and red after that player dies.

After the Wolfchild selects their imitation target, **feeling-watched** wakes that player alone and privately tells them they are being imitated, without identifying the Wolfchild. Shared **Seen it / Not yet** controls require acknowledgement before continuing. The target reads it after **Reveal secrets**. The Wolfchild and target see the imitation mark on the house only with secrets revealed, while the Wolfchild lives. The GM always sees the imitation and lovers' marks.

The GM's dawn death list includes each player's role icon. Deaths caused by Old Knight protection distinguish **Old Knight's Last Stand** (the Knight) from **Old Knight's Revenge** (the Werewolf); these causes carry through to death reveals and village events.

Night deaths are resolved at dawn in the daytime phase, before individual death reveals and the day's win-condition check. When active, the Bearman's dawn report is the first queued morning step, before individual death reveals and the win-condition check.
Every night begins with the GM instruction to tell everyone to close their eyes and go to sleep. No player action is required; the GM continues when ready.

At dawn, the GM's upcoming-steps panel previews the remaining daytime flow even before those steps are queued. Once resolved, the actual queued daytime steps replace that forecast. Next-night steps remain a separate preview.

The Bearman's dawn report is skipped if the Bearman is dead or outside the role pool, including when they die during the night or during later morning reveals. Before confirmation, the GM sees whether the bear growls and why: either closest living neighbour in circular seating order must be Werewolf-aligned, with the Cloaked Wolf treated as a Villager.

The GM's dawn list previews only actual deaths using the same calculation as resolution. Unsuccessful Old Knight protection, potion saves, and an Elder surviving a Werewolf attack appear as small notes below the list, not as death entries.

Cupido's confirmed assignment immediately queues **lovers-meet**: the GM wakes both lovers to meet, then puts them back to sleep. Each lover is told that there is a private message and sees their partner, with hearts above both houses, only after **Reveal secrets**. Other players and display screens never see these private indicators; the GM's private view retains them.

Roles in the pool but not dealt to a player receive GM-only **Pretend** steps at their normal action moments (including first-night roles, Alchemist, Bearman, Big Bad Wolf, and Judge intervention). These steps have no choices, player UI, private results, or gameplay effects; the GM pauses and confirms to continue. Roles outside the pool and assigned roles that have died remain skipped. Conditional abilities such as the Hunter's death shot still require their actual trigger.

The Big Bad Wolf step defaults to **Pass**. A target or pass must be recorded explicitly for the ability to activate; confirming an untouched or empty Big Bad Wolf step leaves the role inactive and does not reveal or kill anyone.

Revealed deaths include their cause in Village events and the death list for all viewers. Buried still hides the victim's role, not the cause of death.
Heartbreak causes also name the player's lover, including in the death list for previously recorded deaths.

When the lynch result already determines the last player's identity, the GM can only confirm it, not choose a different target.
The GM's lynch-result panel previews exactly what confirmation will do: the target and role reveal status, death or Fool individual victory, possible Judge intervention, death-triggered abilities, and the queued following steps.

The chain of votes to spare players continues until exactly one player remains unsaved. That player is the lynch target; having two unsaved players does not end voting or automatically spare the mayor.

Werewolf faction victories award wins to all Werewolf-aligned players, alive or dead, including converted Wolfchildren. Results and recorded match statistics use the same winner list.

A dead Wolfchild's alignment is frozen at death. They win with that faction, including a Villager victory if they died before converting; their imitation target dying later does not change it. Older death records use recorded death order to recover this alignment.

If the lynch target is the Fool, the GM confirms a separate public reveal step, followed by a step announcing the Fool's individual victory. The role stays visible to everyone, the Fool remains alive, and the normal post-lynch flow continues.

During the victory step, a Fool who is mayor must choose another active player as successor (the GM can also record the choice). After victory, the Fool is marked **Won · Out of play**: they are treated as dead for targeting, voting, living neighbours, Wolfchild imitation, and other game mechanics, without a death record or losing their individual victory.

`eventDays` in the snapshot holds the day of each village event, in the same order as `events`: 0 is before the first night, null is unknown (games from before this was kept). The frontend uses it to group the Chronicle by day. Keep both lists aligned by adding events only through `addEvent`.

Players can take back a chosen player until the GM confirms: an empty choice in one of the `CLEARABLE_STEPS` removes the submission. When the GM clears their own decision, the players' recorded choices stay in place.
