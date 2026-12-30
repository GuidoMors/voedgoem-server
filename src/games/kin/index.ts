import type { GameModule } from "../types";
import { armyLimit, population, production } from "./buildings";
import { AREAS_NEEDED, areaLeaders, standings, victoryAuthority, victoryGold } from "./victory";
import { relicTapError, tappedRelics } from "./relics";
import { choosesRuins, exploreOptions, reclaimOptions, ruinsSpots } from "./archeology";
import { CITY_STATES, CITY_STATES_NAME, cityStatesBuildings, empirePlacement, surpressOptions, surpressSources, unifyOptions } from "./empire";
import { explorationPlacer } from "./exploration";
import { oxyliumTiles } from "./ark";
import { eventOptions } from "./events";
import { isDeepOnes, thrallTargets, whisperOptions } from "./deepones";
import { activeLaws, availableLaws, enactedLaw, lawsFor, LAWS, lawBoard } from "./laws";
import { canRebel, ironGripOptions, personalStrength } from "./kingdom";
import { SUBTERFUGE, TACTICS, canCounterattack, subterfugeOf, tacticOptions } from "./tactics";
import { buildOptions, canRevokeWithInfluence, observatoryChoices, demolishOptions, deployOptions } from "./expansion";
import { canYuguan, embarkOptions, harvestOptions, recruitCost, recruitOptions, recruitPayment, reinforceOptions } from "./control";
import { abilityOptions, courtPower, fleeTiles, hasChar } from "./neutrals";
import { influence } from "./hanshu";
import { canHunt, huntTiles, shownResources } from "./lumon";
import { nomadOptions } from "./wanderers";
import { RUTHLESS_COST, canPlea, ruthlessTargets, tradegoods } from "./streams";
import { canCraft } from "./hammers";
import { calculatorOptions, driftTiles, isArkPlayer, massHarvestYield } from "./ark";
import { battleOptions, battleSources, canPredict, canSmite, defenderBase, defenderGenerals, unlockedDice } from "./battle";
import { characterPicker, characterRound, eligibleCharacters } from "./draft";
import { createState, dispatch, isLatePass, kinPicker, lastTilePlacer, riverMaker, tilePlacer } from "./engine";
import { KINS } from "./kins";
import { setupChoices } from "./setup";
import { hasActionCard, moveTargets, movableArmies, sourcesFor, startPlay } from "./play";
import { publicizeOptions, researchOptions } from "./tech";
import { barterInfo, dissolvable } from "./treaties";
import { RIVER_COUNT, edgeId, riverNext, riverShouldStop, riverStarts } from "./world";
import { kinBotMove } from "./bots";
import { loadSave, saveRest } from "./saves";
import { MAX_PLAYERS, MAX_USERS, MIN_PLAYERS, type Action, type KinState, type ReactionState } from "./types";
import { COMMONWEALTH_LAWS } from "./cards.data";
import { DISPLAY_VIEWER } from "../../viewer";

const DESCRIPTION = "An asymmetric strategy game for up to 10 players. Pick a Kin, build, trade, fight and win the chapter.";

// Whether somebody holds Retaliation is a secret, so the others do not see who has to decide, or about what.
const shownReaction = (reaction: ReactionState | undefined, viewer: string) =>
  reaction?.kind === "retaliate" && reaction.owner !== viewer
    ? { kind: "response", owner: null, title: "Waiting for a possible response", text: "", options: [], min: 0, max: 0 }
    : reaction ?? null;

export const kin: GameModule<KinState> = {
  info: {
    id: "kin",
    name: "Kin",
    description: DESCRIPTION,
    maxPlayers: MAX_PLAYERS,
    maxUsers: MAX_USERS
  },
  perViewer: true,
  logFields: ["history", "resultMessages"],

  create: () => createState(),

  // Saves from before a field existed get it filled in here.
  migrate(state) {
    state.options ??= { mode: "short", chapter: "new-dawn", leader: null, testing: false };
    state.options.chapter ??= "new-dawn";
    state.options.leader ??= null;
    // Older games kept every action.
    const old = state as { log?: unknown[] };
    state.eventCount ??= old.log?.length ?? 0;
    delete old.log;
    state.history ??= [];
    if (state.phase !== "lobby") state.gameId ??= crypto.randomUUID();
    state.cards ??= {};
    state.buildings ??= [];
    state.armies ??= [];
    state.items ??= [];
    state.play ??= null;
    if (state.play) { state.play.barter ??= null; state.play.verdicts ??= []; }
    if (state.world?.step === "done" && !state.play) startPlay(state);
    state.tiles ??= [];
    state.world ??= null;
    if (state.world) { state.world.kinPicks ??= {}; state.world.charPicks ??= []; state.world.setup ??= {}; state.world.claimed ??= []; }
  },

  connect(state, userId) {
    const player = state.players[userId];
    if (!player || player.connected) return false;
    player.connected = true;
    return true;
  },

  handle(state, actor, message) {
    if (typeof message.type !== "string") return "ignore";
    const { type: _type, actor: _actor, ...payload } = message;
    const action: Action = { ...payload, type: message.type, actor: { id: actor.userId, username: actor.username, isHost: actor.isHost } };
    const latePass = isLatePass(state, action);
    const error = dispatch(state, action);
    if (!error && action.type === "start") state.gameId = crypto.randomUUID();
    // The browser also shares what you are selecting. When that arrives after the turn has moved on, nobody did anything wrong.
    if (error && (action.type === "selectionStep" || latePass)) return "ignore";
    return error ? { error } : "save";
  },

  // A state that breaks the snapshot, a bot or a turn would make the lobby unusable, so all of those are tried first.
  load: (data, people, actor) => loadSave(data, people, actor, state => {
    for (const id of [...state.order, DISPLAY_VIEWER]) JSON.stringify(kin.snapshot(state, id, new Set(state.order)));
    for (const id of state.order) kinBotMove(state, id);
    for (const id of state.order) {
      const copy = structuredClone(state);
      const move = kinBotMove(copy, id);
      if (move) dispatch(copy, { ...move, type: String(move.type), actor: { id, username: copy.players[id].username, isHost: false } });
    }
  }),

  botMove: kinBotMove,

  openSpots(state, userId) {
    if (state.phase !== "lobby" || state.players[userId] || state.seats.length >= MAX_PLAYERS) return [];
    return [{ type: "join" }];
  },

  disconnect(state, userId) {
    void state;
    void userId;
    return false;
  },

  // Players can only be removed before the game starts: everything on the board belongs to them.
  kick(state, userId) {
    if (state.phase !== "lobby" || !state.players[userId]) return false;
    delete state.players[userId];
    state.seats = state.seats.filter(id => id !== userId);
    if (state.options.leader === userId) state.options.leader = null;
    return true;
  },

  participants: state => new Set(Object.keys(state.players)),

  takeResult(state) {
    if (state.phase !== "results" || state.recorded || !state.result) return null;
    state.recorded = true;
    const winner = state.result.winner;
    return {
      ...(state.gameId ? { resultId: `kin:${state.gameId}` } : {}),
      players: state.order
        .filter(userId => !userId.startsWith("bot-") && !!state.players[userId])
        .map(userId => {
          const kinId = state.world?.kinPicks[userId] ?? "unknown";
          return {
            userId,
            role: kinId,
            won: userId === winner,
            score: state.result!.points[userId] ?? 0,
            extra: state.round
          };
        })
    };
  },

  snapshot(state, viewerId, connected) {
    const viewer = state.players[viewerId];
    const chapterDecision = !!(state.chapter?.pending || state.exploration?.placing || state.empire?.placing || state.play?.schemer || state.play?.donation || state.play?.oppose);
    const board = state.kingdom ? lawBoard(state) : state.laws;
    return {
      phase: state.phase,
      options: state.options,
      round: state.round,
      minPlayers: MIN_PLAYERS,
      order: state.order,
      seats: state.seats.map(id => ({
        id,
        username: state.players[id].username,
        connected: connected.has(id),
        resources: shownResources(state, id),
        relicsTapped: tappedRelics(state.players[id]),
        relicTapReason: state.result ? "The game is over." : relicTapError(state, id),
        characters: Object.values(state.cards).filter(card => card.owner === id).length,
        population: population(state, id),
        armies: state.armies.filter(army => army.owner === id).length,
        armyLimit: armyLimit(state, id),
        production: production(state, id)
      })),
      // The seed and cheats only matter for the host of a testing game.
      testing: state.options.testing,
      seed: state.options.testing ? state.rng.seed : null,
      you: viewer ? { id: viewer.id, resources: shownResources(state, viewer.id) } : null,
      world: state.world && {
        step: state.world.step,
        pile: state.world.pile,
        lastPile: state.world.lastPile ?? null,
        board: state.tiles.map(tile => tile.terrain),
        rivers: state.world.rivers,
        riversDone: state.world.riversDone,
        riverTotal: RIVER_COUNT,
        freeEnd: state.world.freeEnd,
        // Whose turn it is in the current setup step, and where they may click next.
        turn: state.world.step === "tiles" ? tilePlacer(state, state.world)
          : state.world.step === "lastTiles" ? lastTilePlacer(state, state.world)
          : state.world.step === "rivers" ? riverMaker(state, state.world)
          : state.world.step === "kin" ? kinPicker(state, state.world)
          : state.world.step === "setup" ? setupChoices(state)?.player ?? null
          : state.world.step === "chapter" ? explorationPlacer(state) ?? empirePlacement(state)?.player ?? state.chapter?.leader ?? null
          : state.world.step === "done" ? state.play?.turn ?? null
          : characterPicker(state),
        kinPicks: state.world.kinPicks,
        retiredKins: state.chapter?.retiredKins ?? [],
        kins: KINS,
        exploration: state.exploration ? {
          ...state.exploration,
          player: explorationPlacer(state),
          tiles: state.exploration.placing ? ruinsSpots(state) : [],
          ruins: (state.blocks ?? []).filter(block => block.kind === "ruins").length
        } : null,
        empire: state.empire ? {
          emperor: state.empire.emperor,
          placing: state.empire.placing,
          placed: state.empire.placed,
          target: state.empire.queue.length,
          player: empirePlacement(state)?.player ?? null,
          takeover: empirePlacement(state)?.takeover ?? false,
          tiles: empirePlacement(state)?.tiles ?? [],
          cityStates: { id: CITY_STATES, name: CITY_STATES_NAME, buildings: cityStatesBuildings(state).length },
          authority: victoryAuthority(state)
        } : null,
        kingdom: state.kingdom ? {
          ...state.kingdom,
          strength: Object.fromEntries(Object.entries(standings(state)).map(([player, scores]) => [player, scores.strength])),
          personalStrength: Object.fromEntries(state.order.map(player => [player, personalStrength(state, player)])),
          directVassals: state.items.filter(item => item.def === "vassal-treaty" && item.zone === `court:${state.kingdom!.king}`).map(item => item.giver).filter((player): player is string => !!player)
        } : null,
        commonwealth: state.commonwealth ? {
          members: state.commonwealth.members,
          leader: state.commonwealth.leader,
          oppositionLeader: state.commonwealth.oppositionLeader,
          step: state.commonwealth.step,
          value: state.commonwealth.value,
          gold: victoryGold(state)
        } : null,
        // Starting setup: what the player on turn has to place and where they may click.
        setup: state.world.step === "setup" ? setupChoices(state) : null,
        buildings: state.buildings,
        blocks: state.blocks ?? [],
        law: enactedLaw(state) ?? null,
        activeLaws: activeLaws(state),
        forbiddenActions: Object.fromEntries(state.order.map(player => [player, [...new Set(lawsFor(state, player).flatMap(law => law.forbids))]])),
        lawList: [...LAWS, ...COMMONWEALTH_LAWS],
        lawDeck: { deck: board?.deck.length ?? availableLaws(state).length, discard: board?.discard.length ?? 0 },
        // Tactics cards lie open in courts; subterfuge cards are hidden: you only see your own and how many the others hold.
        tacticsList: TACTICS,
        subterfugeList: SUBTERFUGE,
        tactics: {
          deck: state.tactics?.deck.length ?? 0,
          discard: state.tactics?.discard.length ?? 0,
          hands: state.tactics?.hands ?? {},
          archeologist: choosesRuins(state, viewerId)
        },
        subterfuge: {
          deck: state.subterfuge?.deck.length ?? SUBTERFUGE.length,
          discard: state.subterfuge?.discard.length ?? 0,
          mine: subterfugeOf(state, viewerId),
          counts: Object.fromEntries(state.order.map(id => [id, subterfugeOf(state, id).length]))
        },
        armies: state.armies,
        items: state.items,
        play: state.play && {
          phase: state.play.phase,
          turn: state.play.turn,
          selectionStep: state.play.selectionStep ?? null,
          passes: state.play.passes,
          forcePass: state.play.forcePass ?? [],
          donation: state.play.donation ?? null,
          schemer: state.play.schemer ? { player: state.play.schemer.player, activator: state.play.schemer.activator, event: state.play.schemer.event } : null,
          oppose: state.play.oppose ?? null,
          autoEventPass: !chapterDecision && state.play.phase === "event" && eventOptions(state, viewerId).length === 0,
          move: state.play.move && { ...state.play.move, targets: moveTargets(state, state.play.move) },
          // What the player on turn can tap, which armies could go somewhere with a Move, and the technologies they can Research or Publicize.
          options: state.play.phase === "control" && !state.play.move && !chapterDecision
            ? {
              sources: sourcesFor(state, state.play.turn, "control"),
              rebel: canRebel(state, state.play.turn),
              unify: unifyOptions(state, state.play.turn),
              surpress: surpressOptions(state, state.play.turn),
              // Surpress can be paid with a card of any archetype.
              surpressSources: state.empire ? surpressSources(state, state.play.turn) : [],
              ironGrip: ironGripOptions(state, state.play.turn),
              armies: [],
              research: [],
              publicize: [],
              dissolve: [],
              barter: null,
              recruit: recruitOptions(state, state.play.turn, canYuguan(state, state.play.turn)),
              yuguan: canYuguan(state, state.play.turn),
              predict: canPredict(state, state.play.turn, "liangzhuge", 0),
              reinforce: reinforceOptions(state, state.play.turn),
              harvest: harvestOptions(state, state.play.turn),
              embark: embarkOptions(state, state.play.turn),
              explore: exploreOptions(state, state.play.turn),
              oxylium: oxyliumTiles(state, state.play.turn),
              battle: battleOptions(state, state.play.turn),
              battleSources: battleSources(state, state.play.turn),
              hunt: canHunt(state, state.play.turn, "taahira")
                ? state.armies.filter(army => army.owner === state.play!.turn && army.tile >= 0).map(army => ({ army: army.id, tiles: huntTiles(state, state.play!.turn, army) }))
                : [],
              smite: canSmite(state, state.play.turn, "barendam"),
              goldRecruit: recruitPayment(state, state.play.turn, true) === "gold",
              manaRecruit: recruitPayment(state, state.play.turn, "mana") === "mana",
              recruitCost: recruitCost(state, state.play.turn),
              dice: unlockedDice(state, state.play.turn)
            }
            : state.play.phase === "expansion" && !state.play.move && !chapterDecision
            ? {
              sources: sourcesFor(state, state.play.turn, "expansion"),
              armies: [],
              research: [],
              publicize: [],
              dissolve: [],
              barter: null,
              build: buildOptions(state, state.play.turn),
              observatory: observatoryChoices(state, state.play.turn),
              deploy: deployOptions(state, state.play.turn),
              demolish: demolishOptions(state, state.play.turn),
              reclaim: reclaimOptions(state, state.play.turn),
              revoke: activeLaws(state).length > 0,
              revokeLaws: activeLaws(state),
              revokeInfluence: canRevokeWithInfluence(state, state.play.turn),
              craft: canCraft(state, state.play.turn)
            }
            : state.play.phase === "discovery" && !state.play.move && !chapterDecision
            ? {
              sources: sourcesFor(state, state.play.turn, "discovery"),
              armies: movableArmies(state, state.play.turn).map(army => army.id),
              research: researchOptions(state, state.play.turn),
              publicize: publicizeOptions(state, state.play.turn),
              dissolve: dissolvable(state, state.play.turn),
              barter: barterInfo(state, state.play.turn),
              nomads: hasActionCard(state, state.play.turn, "nomads") ? nomadOptions(state, state.play.turn) : [],
              ruthless: hasActionCard(state, state.play.turn, "ruthless-capitalists") && tradegoods(state, state.play.turn) >= RUTHLESS_COST ? ruthlessTargets(state, state.play.turn) : [],
              drift: hasActionCard(state, state.play.turn, "drifting-citadel") ? driftTiles(state, state.play.turn) : [],
              longReach: hasChar(state, state.play.turn, "loong") && influence(state, state.play.turn) >= 1
            }
            : null,
          // The subterfuge card in an offer is a secret of the player who made it.
          barter: state.play.barter && { ...state.play.barter, subterfuge: state.play.barter.from === viewerId ? state.play.barter.subterfuge : undefined },
          // A battle waiting for its defender; the attacker's dice stay hidden until the roll.
          battle: state.play.battle ? (({ dice: _hidden, ...open }) => ({
            ...open,
            base: defenderBase(state, open.defender, open.tile),
            generals: defenderGenerals(state, open.defender),
            smite: canSmite(state, open.defender, "barendam"),
            predict: canPredict(state, open.defender, "liangzhuge", 0),
            plea: canPlea(state, open.defender, "qumono"),
            flee: { tiles: fleeTiles(state, open.defender) },
            dice: unlockedDice(state, open.defender),
            counterattack: open.defender === viewerId && canCounterattack(state, viewerId, open.attacker),
            round: open.round ? { stage: open.round.stage, report: open.round.report } : null
          }))(state.play.battle) : null,
          reaction: shownReaction(state.play.reactions?.[0], viewerId),
          report: state.play.report ?? null,
          found: state.play.found ?? null,
          council: state.play.council ? { ...state.play.council, grand: undefined, canGrand: !state.play.council.king && hasChar(state, viewerId, "yamanano") && influence(state, viewerId) >= 1, grandBy: state.play.council.grand ?? [] } : null,
          councilResult: state.play.councilResult ?? null,
          auction: state.play.auction ?? null,
          auctionResult: state.play.auctionResult ?? null,
          notice: state.play.notice ?? null,
          quantum: state.play.quantum && state.play.quantum.player === viewerId ? state.play.quantum : state.play.quantum ? { player: state.play.quantum.player, kind: state.play.quantum.kind, options: [], pick: state.play.quantum.pick, activator: state.play.quantum.activator } : null,
          abilities: !chapterDecision && !state.play.battle && !state.play.move && !state.play.barter && !state.play.council && !state.play.auction && !state.play.quantum && !state.play.consent
            ? abilityOptions(state, state.play.turn)
            : [],
          tacticOptions: !chapterDecision && ["discovery", "expansion", "control"].includes(state.play.phase) && !state.play.move && !state.play.barter && !state.play.battle && !state.play.council && !state.play.auction && !state.play.quantum && !state.play.consent
            ? tacticOptions(state, state.play.turn)
            : [],
          events: state.play.phase === "event" && !chapterDecision ? eventOptions(state, state.play.turn) : [],
          // Deep Ones: Chosen Thrall (your secret choice) and the targets of Chosen Thrall and Whispered Gifts.
          thrall: state.thralls?.[viewerId] ?? null,
          thrallTargets: !chapterDecision && state.play.phase === "event" && isDeepOnes(state, state.play.turn) ? thrallTargets(state, state.play.turn) : [],
          whisper: !chapterDecision && state.play.phase === "event" && isDeepOnes(state, state.play.turn) ? whisperOptions(state, state.play.turn) : null,
          consent: state.play.consent ? { ...state.play.consent, plea: state.play.consent.plea ? true : undefined } : null,
          // Calculators: the prediction is secret; each player only sees their own.
          predictions: (state.predictions ?? []).filter(entry => entry.player === viewerId),
          calculators: !chapterDecision && state.play.phase === "event" && isArkPlayer(state, state.play.turn) ? calculatorOptions(state, state.play.turn) : null,
          massHarvest: massHarvestYield(state, state.play.turn),
          sabotaged: state.sabotaged ?? [],
          verdicts: state.play.verdicts.filter(entry => state.items.some(item => item.id === entry.treaty))
        },
        // Every claimed character with its owner, the stack still to draw from, and what the player on turn may take.
        charClaims: Object.fromEntries(Object.values(state.cards).filter(card => card.owner).map(card => [card.id, card.owner])),
        charTapped: Object.values(state.cards).filter(card => card.tapped).map(card => card.id),
        borrowed: state.borrowed ?? {},
        // The power every claimed character has now, which for some differs from the printed one.
        charPowers: Object.fromEntries(Object.values(state.cards).filter(card => card.owner).map(card => [card.id, courtPower(state, card)])),
        charPool: Object.values(state.cards).map(card => card.id),
        charRound: state.world.step === "characters" ? characterRound(state) : null,
        charEligible: state.world.step === "characters" ? eligibleCharacters(state, characterPicker(state)!, characterRound(state)).map(c => c.id) : [],
        riverChoices: state.world.step !== "rivers" ? [] : state.world.freeEnd ? riverNext(state.world, state.world.freeEnd) : riverStarts(state.world, state.tiles.map(tile => tile.terrain)),
        riverEndChoices: state.world.step === "rivers" && state.world.freeEnd
          ? riverNext(state.world, state.world.freeEnd).filter(vertex => riverShouldStop({
            ...state.world!,
            rivers: { ...state.world!.rivers, [edgeId(state.world!.freeEnd!, vertex)]: state.world!.riversDone }
          }, state.tiles.map(tile => tile.terrain), vertex))
          : []
      },
      eventCount: state.eventCount,
      resultMessages: state.resultMessages ?? [],
      // What a save file needs besides the rest of the snapshot, secrets included. An admin's bot views use the main snapshot's copy.
      ...(viewerId.startsWith("bot-") ? {} : {
        history: state.history,
        save: state.phase === "lobby" || viewerId === DISPLAY_VIEWER ? null : saveRest(state)
      }),
      victory: state.order.length > 0 && state.phase !== "lobby" ? {
        chapter: state.chapter?.current ?? "new-dawn",
        leader: state.chapter?.leader ?? null,
        needed: AREAS_NEEDED,
        standings: standings(state),
        leaders: areaLeaders(state),
        points: state.chapter?.points ?? {},
        pending: state.chapter?.pending ?? null,
        history: state.chapter?.history ?? [],
        result: state.result ?? null
      } : null
    };
  }
};
