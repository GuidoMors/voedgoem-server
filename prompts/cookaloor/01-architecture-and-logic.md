# Cookaloor — Game Rules and Overall Behaviour

## 1. Overview

Cookaloor is a kitchen game in which players move around a kitchen, collect ingredients and tools, prepare food, and submit completed dishes to fulfil recipes. It supports cooperative and versus modes.

The game is played on a grid-based kitchen layout. Players move around the kitchen and interact with the objects and items around them.
The grids for the kitchens are found in kitchens.json. Ignore the template kitchen, it should not be a playable kitchen. What each tile means is found in KitchenHashes.js. Kitchens with 111 doors and 222 doors are kitchens for the versus game mode. Kitchen without 111 and 222 doors are kitchens for the cooperative game mode.

A `333` yellow-door tile is treated as a regular floor tile in the current implementation because no third team exists. It must not change mode eligibility or act as a team door unless third-team support is added later.

The result of an interaction depends on the player's current situation, what they are holding, what is directly in front of them, and whether the relevant object can be used. For specific interactions, check the spacebar priority and controls/interaction documents.

The goal is to collect ingredients from dispensers, interact with them by cooking them or chopping them, to make dishes. Dishes are submitted to the submit counter. Only dishes that are requested can be submitted. Cooperative submissions can gain or lose points; versus recipes determine lives and replacement flow rather than points.
To find all the recipes check the recipes.json. Each recipe also has a difficulty. At the beginning of the game, only recipes with difficulty 1 are selected. Every 240 seconds (4 minutes), the selectable difficulty phase increases by 1. At each phase, only recipes with the exact current difficulty are selectable. Difficulty stops increasing at 6.

If the context of a specific game element is not clear, check the game files folder to find out.

If you need a graphic for something, look in the images folder for the graphic.

To make the kitchens, check the kitchens.json file in the resource folder. Playable Kitchens should be selectable in the main menu. Some kitchens are only playable in cooperative, others only playable in versus game mode.

When using models for the players of the game, use the avatars that players have generated.

## 2. Players and Teams

Players have individual positions and facing directions. The starting positions of players are found in kitchens.json.

The game has exactly 2 modes: cooperative and versus. In cooperative all players belong to the same team. In versus, players belong to different teams. Legacy timed or target-score source modes are not part of the supported implementation.

Recipes and team progress are associated with the relevant team.

In versus mode, players can switch teams while in the lobby. Team assignment is not permanent until the game starts.

At the start of a game, the cooperative mode has 3 active recipes. Versus mode starts each team with 2 active recipes.

## 3. Movement and Facing

Players can move in four main directions:

- Up
- Down
- Left
- Right

A player's facing direction determines which nearby tile or item is considered to be in front of them when they interact.

Moving and interacting are separate actions. Pressing the interaction button does not itself mean that the player moves.

When the interaction button is used without specifying a new direction, the game uses the player's existing facing direction.

## 4. Items and Hands

Players can carry ingredients and tools.

An item stack can contain one or more ingredients and may also contain a tool.

A player counts as holding something if they have at least one ingredient or if they are carrying a tool. Carrying a tool by itself is enough to count as having something in hand.

Items can be on the floor or in a player's hands.

When a player interacts with a nearby item while their hands are empty, the item can be collected.

When a player interacts while carrying something, the carried stack is handled first.

The items and tools that exist are found in ingredients.json and tools.json

## 5. Combining Items

When a player places their carried stack where another stack already exists, the game attempts to combine the two stacks.

The resulting stack depends on the ingredients and tools involved and on the available combination rules.

When ingredients are added to an existing ground stack, any processing progress associated with that ground stack is reset before the combination is completed.

Combining `poop` with a `plate` produces `poop` on a `dirty_plate`. This special dirty-plate combination is retained.

## 6. Kitchen Tiles

Kitchen tiles can have different purposes.

Depending on the tile, interacting with it may:

- Dispenser: Provide an ingredient or tool.
- Processor: Process or transform an item.
- Submit counter: Accept a completed dish for submission.
- Trash: Delete an item.
- Trigger another tile-specific behaviour.

For what tiles do, check the tiles.json.
An item can only be used by a tile when it meets that tile's compatibility requirements.

## 7. Dispensers

A dispenser can provide a configured ingredient or tool.

A player can receive an item from a dispenser only when:

- Their hands are empty.
- There is no eligible ground item to collect in front of them.
- The tile in front of them is a dispenser.
- The dispenser has at least one remaining use.

Each successful use consumes one available charge. Unless specifically stated otherwise, dispensers have infinite charges.

The dispenser provides the item assigned to it. A tomato dispenser puts the tomato item into the hands of the player interacting with it. The game first treats the configured item as an ingredient if it is a recognised ingredient; otherwise, it treats it as a tool.

A dispenser with no remaining charges does not provide an item.

## 8. Processing Items

Some kitchen tiles process items over time. The item may need to remain in the appropriate place while the processing takes place.

Processing progress is associated with the item being processed.

Picking up an item can stop its current processing. Moving during manual processing can also interrupt that processing.

When ingredients are added to an existing ground stack, the existing processing progress is reset.

Some tile actions happen immediately, while others require a processing period.

Processing is detailed in the transitions.json

The orphan `rice` / `rice_cooked` transition is not supported: rice and rice-cooked ingredients do not exist in the ingredient catalog and no kitchen dispenses rice.

Source-derived processor durations are:

- Cutting board: 6 seconds per chop.
- Sink: 4 seconds per clean.
- Furnace: 11 seconds per automatic cooking transition.

Cutting and washing require placing the stack on the station and remaining
stationary. Movement pauses manual processing; carried stacks never process.
Furnaces continue unattended and automatically begin the next transition after
each successful conversion. A missing processing transition produces `poop`,
retains the tool and stops. An empty pan alone does not start cooking.

## 9. Recipes and Submissions

Recipes specify which ingredients are required.

To submit a dish, the player must place a stack containing a plate onto a submission tile.

The game checks the submitted ingredients against the recipes belonging to the player's team.

A recipe is accepted only when the submitted ingredient list contains exactly the required ingredients, in exactly the required order.

Having the correct ingredients in a different order is not sufficient.

### Successful Submission

When a submission matches a recipe:

- The recipe is completed and removed.
- In cooperative mode, the team receives points according to the cooperative score formula.
- The score is `floor(recipe.points × (1 + 0.5 × (remaining seconds ÷ 120)))`. This gives up to a 50% time bonus.
- The team's completed-recipe count increases.
- In cooperative mode, the same team receives a replacement recipe.

### Failed Submission

When a submission does not match a recipe:

- In cooperative mode, a wrong submission subtracts 25 points from the submitting team's score.
- In versus mode, a wrong submission has no score or life effect.
- The team's failed-submission count increases.

Either a successful or unsuccessful plated submission consumes the submitted
ground stack and queues a dirty-dish return at the next plate dispenser,
round-robin. Each dispenser adds one available charge every 10 seconds while its
return queue is nonempty; existing charges and ground stacks are untouched.

Each plate dispenser starts with one `dirty_plate` and has a finite available
supply. Place the dirty dish on a sink and remain still for 4 seconds to turn it
into a clean `plate`. Interrupted washing retains progress, including while
carried, but cannot advance again until the dish is placed back on a sink.

## 10. Game Time and Ending Conditions for cooperative

The game tracks time as part of its game state.

Each recipe has a duration of 120 seconds (2 minutes). If it is not submitted before the timer reaches zero, the team subtracts 50 points in cooperative mode; in versus mode it expires according to the versus timeout rules.

Scores, completed recipes, failures and other configured conditions contribute to the final outcome.

The cooperative team starts with 3 lives. The team loses 1 life whenever a recipe expires. The game ends when the cooperative team has 0 lives.

The game can be paused by the host. Ordinary players cannot pause the game through the host-only pause control.

Only cooperative games contribute to the Cookaloor high-score table.


## 11. Game Time and Ending Conditions for versus game mode

Each team has lives. When a team has a recipe time out, that team loses 1 life and the timed-out recipe is transferred to the other team as if the other team had received it through a completed submission. No replacement recipe is added to the expired-team side for that timeout. When a team completes a recipe at the submit counter, the other team receives a new recipe. The first team to lose all lives loses the game, and the other team is the winner.

The transferred recipe starts with a fresh 120-second timer.

Versus recipes are points-neutral: completing or expiring a recipe does not use the cooperative score formula. Lives determine victory.
Recipe expiration in versus costs 1 life and no points. Wrong submissions in versus cost neither lives nor points. Lives determine victory.

A team starts with 3 lives.

At exactly 5 minutes elapsed, each team gains 1 additional active recipe.

## 12. Important Interaction Principles

- The player's hands determine the first interaction priority.
- A carried tool counts as an item being held, even when no ingredients are carried.
- A reachable ground item is considered before a dispenser.
- A dispenser is considered before other tile-specific interactions.
- A player interacts with the tile and items in front of their current facing direction.
- Placing an item on a tile can trigger that tile's behaviour immediately or begin processing.
- Submitting a recipe is a consequence of placing a plated stack on a submission tile; it is not a separate type of interaction.