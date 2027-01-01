import assert from "node:assert/strict";
import test from "node:test";
import type { Env } from "../../env";
import { favoredWordKey, normalizeFavoredWord } from "../../favored-word-votes";
import { codenames, pickWordsByCategory, TURN_MS } from "./index";
import { WORDS } from "./words.generated";

test("Woerdgoem selects only one copy when favored words duplicate a category entry", () => {
  const word = "a unique duplicated test word";
  const selected = pickWordsByCategory(100000, [
    { category: "test-category", word },
    { category: "test-category", word: word.toUpperCase() },
    { category: "test-category", word }
  ], []);
  assert.equal(selected.filter(item => normalizeFavoredWord(item) === word).length, 1);
  assert.equal(new Set(selected.map(normalizeFavoredWord)).size, selected.length);
});

test("Woerdgoem draws unique board words from its filtered category pools", () => {
  const state = codenames.create();
  state.phase = "draft";
  state.wordCount = 60;
  state.seats = {
    redSpy: { id: "redSpy", username: "Red Spy", team: "red", role: "spymaster", order: 0 },
    redOperative: { id: "redOperative", username: "Red Operative", team: "red", role: "operative", order: 1 },
    blueSpy: { id: "blueSpy", username: "Blue Spy", team: "blue", role: "spymaster", order: 2 },
    blueOperative: { id: "blueOperative", username: "Blue Operative", team: "blue", role: "operative", order: 3 }
  };
  const connected = new Map(Object.values(state.seats).map(seat => [seat.id, seat.username]));

  const result = codenames.handle(state, {
    userId: "redSpy",
    username: "Red Spy",
    isHost: true,
    isAdmin: false
  }, { type: "begin" }, { connected });

  assert.equal(result, "save");
  assert.equal(state.board.length, 60);
  const wordPool = new Set(WORDS.map(word => word.toLocaleLowerCase("en-US")));
  assert.ok(state.board.every(card => wordPool.has(card.word.toLocaleLowerCase("en-US"))));
  assert.equal(new Set(state.board.map(card => card.word.toLocaleLowerCase("en-US"))).size, 60);
});

test("Woerdgoem rejects actions received after the active turn deadline", () => {
  const originalNow = Date.now;
  let now = 10_000;
  Date.now = () => now;

  try {
    const state = codenames.create();
    state.phase = "playing";
    state.turn = "red";
    state.turnEndsAt = now - 1;
    state.clue = null;
    state.seats = {
      redSpy: {
        id: "redSpy",
        username: "Red Spy",
        team: "red",
        role: "spymaster",
        order: 0
      },
      blueSpy: {
        id: "blueSpy",
        username: "Blue Spy",
        team: "blue",
        role: "spymaster",
        order: 1
      }
    };
    const connected = new Map([
      ["redSpy", "Red Spy"],
      ["blueSpy", "Blue Spy"]
    ]);

    const outcome = codenames.handle(state, {
      userId: "redSpy",
      username: "Red Spy",
      isHost: false,
      isAdmin: false
    }, { type: "clue", word: "valid", number: 2 }, { connected });

    assert.equal(outcome, "save");
    assert.equal(state.turn, "blue");
    assert.equal(state.clue, null);
    assert.equal(state.timeBank.red, 0);
    assert.equal(state.turnEndsAt, now + TURN_MS);
  } finally {
    Date.now = originalNow;
  }
});

test("Woerdgoem clears stale tags when a match returns to the lobby or starts", () => {
  const state = codenames.create();
  state.tags = [{ index: 2, userId: "player" }];

  state.phase = "results";
  codenames.handle(state, {
    userId: "host",
    username: "Host",
    isHost: true,
    isAdmin: false
  }, { type: "exit" }, { connected: new Map([["host", "Host"]]) });

  assert.deepEqual(state.tags, []);

  state.seats = {
    redSpy: {
      id: "redSpy",
      username: "Red Spy",
      team: "red",
      role: "spymaster",
      order: 0
    },
    redOperative: {
      id: "redOperative",
      username: "Red Operative",
      team: "red",
      role: "operative",
      order: 1
    },
    blueSpy: {
      id: "blueSpy",
      username: "Blue Spy",
      team: "blue",
      role: "spymaster",
      order: 2
    },
    blueOperative: {
      id: "blueOperative",
      username: "Blue Operative",
      team: "blue",
      role: "operative",
      order: 3
    }
  };
  state.tags = [{ index: 4, userId: "redOperative" }];

  codenames.handle(state, {
    userId: "redSpy",
    username: "Red Spy",
    isHost: true,
    isAdmin: false
  }, { type: "start", wordCount: 25, hintLimit: 3 }, {
    connected: new Map([
      ["redSpy", "Red Spy"],
      ["redOperative", "Red Operative"],
      ["blueSpy", "Blue Spy"],
      ["blueOperative", "Blue Operative"]
    ])
  });

  assert.equal(state.phase, "draft");

  codenames.handle(state, {
    userId: "redSpy",
    username: "Red Spy",
    isHost: true,
    isAdmin: false
  }, { type: "begin" }, {
    connected: new Map([
      ["redSpy", "Red Spy"],
      ["redOperative", "Red Operative"],
      ["blueSpy", "Blue Spy"],
      ["blueOperative", "Blue Operative"]
    ])
  });

  assert.equal(state.phase, "playing");
  assert.deepEqual(state.tags, []);
});

test("Woerdgoem players can unseat themselves only during lobby and draft", () => {
  const connected = new Map([
    ["redSpy", "Red Spy"],
    ["redOperative", "Red Operative"],
    ["blueSpy", "Blue Spy"]
  ]);
  const state = codenames.create();
  state.seats = {
    redSpy: {
      id: "redSpy",
      username: "Red Spy",
      team: "red",
      role: "spymaster",
      order: 0
    },
    redOperative: {
      id: "redOperative",
      username: "Red Operative",
      team: "red",
      role: "operative",
      order: 1
    },
    blueSpy: {
      id: "blueSpy",
      username: "Blue Spy",
      team: "blue",
      role: "spymaster",
      order: 2
    }
  };

  const redOperative = {
    userId: "redOperative",
    username: "Red Operative",
    isHost: false,
    isAdmin: false
  };

  assert.equal(
    codenames.handle(state, redOperative, { type: "unseat" }, { connected }),
    "ignore"
  );
  assert.ok(state.seats.redOperative);

  assert.equal(codenames.kick?.(state, "redOperative"), true);
  assert.equal(state.seats.redOperative, undefined);

  assert.equal(
    codenames.handle(state, {
      userId: "spectator",
      username: "Spectator",
      isHost: false,
      isAdmin: false
    }, { type: "unseat" }, { connected }),
    "ignore"
  );

  state.phase = "draft";
  state.draftTurn = "red";
  assert.equal(
    codenames.handle(state, {
      userId: "redSpy",
      username: "Red Spy",
      isHost: true,
      isAdmin: false
    }, { type: "leave" }, { connected }),
    "ignore"
  );
  assert.ok(state.seats.redSpy);

  assert.equal(codenames.kick?.(state, "redSpy"), true);
  assert.equal(state.seats.redSpy, undefined);

  state.phase = "playing";
  state.seats.blueSpy = {
    id: "blueSpy",
    username: "Blue Spy",
    team: "blue",
    role: "spymaster",
    order: 2
  };
  assert.equal(
    codenames.handle(state, {
      userId: "blueSpy",
      username: "Blue Spy",
      isHost: false,
      isAdmin: false
    }, { type: "unseat" }, { connected }),
    "ignore"
  );
  assert.equal(state.seats.blueSpy.role, "spymaster");
});

test("Woerdgoem rejects clue number zero and invalid lobby settings", () => {
  const connected = new Map([
    ["redSpy", "Red Spy"],
    ["redOperative", "Red Operative"]
  ]);
  const state = codenames.create();
  state.phase = "playing";
  state.turn = "red";
  state.turnEndsAt = Date.now() + TURN_MS;
  state.board = [{ word: "alpha", color: "red", revealed: false }];
  state.seats = {
    redSpy: {
      id: "redSpy",
      username: "Red Spy",
      team: "red",
      role: "spymaster",
      order: 0
    },
    redOperative: {
      id: "redOperative",
      username: "Red Operative",
      team: "red",
      role: "operative",
      order: 1
    }
  };

  const outcome = codenames.handle(state, {
    userId: "redSpy",
    username: "Red Spy",
    isHost: true,
    isAdmin: false
  }, { type: "clue", word: "bravo", number: 0 }, { connected });

  assert.deepEqual(outcome, { error: "The number must be 1-9 or unlimited." });
  assert.equal(state.clue, null);

  const lobby = codenames.create();
  lobby.seats = {
    redSpy: {
      id: "redSpy",
      username: "Red Spy",
      team: "red",
      role: "spymaster",
      order: 0
    },
    blueSpy: {
      id: "blueSpy",
      username: "Blue Spy",
      team: "blue",
      role: "spymaster",
      order: 1
    }
  };

  assert.deepEqual(codenames.handle(lobby, {
    userId: "redSpy",
    username: "Red Spy",
    isHost: true,
    isAdmin: false
  }, { type: "start", wordCount: 8, hintLimit: 3 }, { connected }), {
    error: "Choose between 9 and 60 words."
  });
  assert.deepEqual(codenames.handle(lobby, {
    userId: "redSpy",
    username: "Red Spy",
    isHost: true,
    isAdmin: false
  }, { type: "start", wordCount: 25, hintLimit: 11 }, { connected }), {
    error: "Hints per spymaster must be between 0 and 10."
  });
});

test("Woerdgoem revealed board words do not block clues", () => {
  const state = codenames.create();
  state.phase = "playing";
  state.turn = "red";
  state.turnEndsAt = Date.now() + TURN_MS;
  state.board = [
    { word: "alpha", color: "red", revealed: true },
    { word: "beta", color: "blue", revealed: false }
  ];
  state.seats = {
    redSpy: {
      id: "redSpy",
      username: "Red Spy",
      team: "red",
      role: "spymaster",
      order: 0
    }
  };

  const outcome = codenames.handle(state, {
    userId: "redSpy",
    username: "Red Spy",
    isHost: false,
    isAdmin: false
  }, { type: "clue", word: "alpha", number: 2 }, {
    connected: new Map([["redSpy", "Red Spy"]])
  });

  assert.equal(outcome, "save");
  assert.equal(state.clue?.word, "alpha");
});

test("Woerdgoem reset clears match-only state", () => {
  const state = codenames.create();
  state.phase = "results";
  state.board = [{ word: "alpha", color: "assassin", revealed: true }];
  state.hints = [{ index: 0, spymasterId: "redSpy", targetId: "redOperative" }];
  state.hintsUsed = { redSpy: 1 };
  state.tags = [{ index: 0, userId: "redOperative" }];
  state.assassinBy = "blueOperative";
  state.recorded = true;
  state.turnEndsAt = 123456;
  state.timeBank = { red: 1000, blue: 2000 };
  state.turnsStarted = { red: 2, blue: 1 };

  assert.equal(codenames.handle(state, {
    userId: "host",
    username: "Host",
    isHost: true,
    isAdmin: false
  }, { type: "exit" }, {
    connected: new Map([["host", "Host"]])
  }), "save");

  assert.equal(state.phase, "lobby");
  assert.deepEqual(state.seats, {});
  assert.deepEqual(state.board, []);
  assert.deepEqual(state.hints, []);
  assert.deepEqual(state.hintsUsed, {});
  assert.deepEqual(state.tags, []);
  assert.equal(state.assassinBy, null);
  assert.equal(state.recorded, false);
  assert.equal(state.turnEndsAt, null);
  assert.deepEqual(state.timeBank, { red: 0, blue: 0 });
  assert.deepEqual(state.turnsStarted, { red: 0, blue: 0 });
});

test("Woerdgoem returns all players to spectators when returning to the lobby", () => {
  for (const [phase, action] of [["results", "exit"], ["playing", "abort"], ["draft", "abort"]] as const) {
    const state = codenames.create();
    state.phase = phase;
    state.nextOrder = 4;
    state.seats = {
      redSpy: { id: "redSpy", username: "Red Spy", team: "red", role: "spymaster", order: 0 },
      redOp: { id: "redOp", username: "Red Op", team: "red", role: "operative", order: 1 },
      blueSpy: { id: "blueSpy", username: "Blue Spy", team: "blue", role: "spymaster", order: 2 },
      blueOp: { id: "blueOp", username: "Blue Op", team: "blue", role: "operative", order: 3 }
    };
    const connected = new Map([
      ["redSpy", "Red Spy"], ["redOp", "Red Op"], ["blueSpy", "Blue Spy"], ["spectator", "Spectator"]
    ]);
    const host = { userId: "redSpy", username: "Red Spy", isHost: true, isAdmin: false };
    assert.equal(codenames.handle(state, host, { type: action }, { connected }), "save");
    assert.equal(state.phase, "lobby");
    assert.deepEqual(state.seats, {});
    assert.equal(state.nextOrder, 4);
    const players = codenames.participants(state);
    assert.equal(players.size, 0);
    assert.deepEqual([...connected.keys()].filter(id => !players.has(id)), [...connected.keys()]);
  }
});

test("Woerdgoem guesses handle tags, assassin wins and agent wins", () => {
  const connected = new Map([
    ["redSpy", "Red Spy"],
    ["redOperative", "Red Operative"]
  ]);
  const state = codenames.create();
  state.phase = "playing";
  state.turn = "red";
  state.turnEndsAt = Date.now() + TURN_MS;
  state.clue = { word: "target", number: 1, max: 2, guesses: 0 };
  state.history = [{ team: "red", clue: "target", number: 1, guesses: [] }];
  state.tags = [{ index: 0, userId: "redOperative" }];
  state.board = [
    { word: "assassin", color: "assassin", revealed: false },
    { word: "agent-one", color: "red", revealed: false },
    { word: "agent-two", color: "red", revealed: false }
  ];
  state.seats = {
    redSpy: {
      id: "redSpy",
      username: "Red Spy",
      team: "red",
      role: "spymaster",
      order: 0
    },
    redOperative: {
      id: "redOperative",
      username: "Red Operative",
      team: "red",
      role: "operative",
      order: 1
    }
  };

  assert.equal(codenames.handle(state, {
    userId: "redOperative",
    username: "Red Operative",
    isHost: false,
    isAdmin: false
  }, { type: "tag", index: 0 }, { connected }), "save");
  assert.equal(state.tags.some(tag => tag.index === 0 && tag.userId === "redOperative"), false);

  assert.equal(codenames.handle(state, {
    userId: "redOperative",
    username: "Red Operative",
    isHost: false,
    isAdmin: false
  }, { type: "guess", index: 1 }, { connected }), "save");
  assert.equal(state.phase, "playing");
  assert.equal(state.board[1].revealed, true);
  assert.deepEqual(state.tags, []);

  state.board[0].revealed = false;
  assert.equal(codenames.handle(state, {
    userId: "redOperative",
    username: "Red Operative",
    isHost: false,
    isAdmin: false
  }, { type: "guess", index: 0 }, { connected }), "save");
  assert.equal(state.phase, "results");
  assert.equal(state.winner, "blue");
  assert.equal(state.endReason, "assassin");
  assert.equal(state.assassinBy, "redOperative");
  assert.deepEqual(state.tags, []);
  assert.equal(state.turnEndsAt, null);
});

test("Woerdgoem asks each seated player privately, adds answers to cards, and reveals their authors at results", () => {
  const state = codenames.create();
  const players = [
    { userId: "redSpy", username: "Red Spy", team: "red", role: "spymaster" },
    { userId: "redOp", username: "Red Operative", team: "red", role: "operative" },
    { userId: "blueSpy", username: "Blue Spy", team: "blue", role: "spymaster" },
    { userId: "blueOp", username: "Blue Operative", team: "blue", role: "operative" }
  ] as const;
  const connected = new Map(players.map(player => [player.userId, player.username]));

  for (const player of players) {
    assert.equal(codenames.handle(state, {
      userId: player.userId,
      username: player.username,
      isHost: player.userId === "redSpy",
      isAdmin: false
    }, { type: "seat", team: player.team, role: player.role }, { connected }), "save");
  }

  const question = codenames.snapshot(state, "redSpy", new Set(connected.keys())).myQuestion as {
    category: string;
    question: string;
    answer: string;
    answered: boolean;
  };
  assert.ok(question.question.length > 0);
  assert.equal(question.answered, false);
  assert.equal(codenames.snapshot(state, "redOp", new Set(connected.keys())).myQuestion !== null, true);

  assert.equal(codenames.handle(state, {
    userId: "redSpy",
    username: "Red Spy",
    isHost: true,
    isAdmin: false
  }, { type: "question_answer", word: "  Red   Fox " }, { connected }), "save");
  assert.equal(state.answers.redSpy, "Red Fox");
  assert.equal(codenames.handle(state, {
    userId: "redOp",
    username: "Red Operative",
    isHost: false,
    isAdmin: false
  }, { type: "question_answer", word: null }, { connected }), "save");
  assert.equal(state.answers.redOp, null);
  assert.equal(codenames.handle(state, {
    userId: "blueSpy",
    username: "Blue Spy",
    isHost: false,
    isAdmin: false
  }, { type: "question_answer", word: "red fox" }, { connected }), "save");
  const blueQuestion = codenames.snapshot(state, "blueOp", new Set(connected.keys())).myQuestion as { answer: string };
  assert.equal(blueQuestion.answer, "");

  assert.equal(codenames.handle(state, {
    userId: "redSpy",
    username: "Red Spy",
    isHost: true,
    isAdmin: false
  }, { type: "start", wordCount: 25, hintLimit: 3 }, { connected }), "save");
  assert.equal(codenames.handle(state, {
    userId: "redSpy",
    username: "Red Spy",
    isHost: true,
    isAdmin: false
  }, { type: "begin" }, { connected }), "save");
  assert.ok(state.board.some(card => card.word === "Red Fox"));
  assert.equal(state.board.filter(card => normalizeFavoredWord(card.word) === "red fox").length, 1);
  assert.equal((codenames.snapshot(state, "redSpy", new Set(connected.keys())).recommendations as unknown[]).length, 0);

  state.phase = "results";
  state.winner = "red";
  const recommendations = codenames.snapshot(state, "blueSpy", new Set(connected.keys())).recommendations as {
    userId: string;
    username: string;
    category: string;
    word: string;
    hasVoted: boolean;
  }[];
  assert.equal(recommendations.length, 2);
  assert.deepEqual(recommendations.find(item => item.userId === "redSpy"), {
    id: "redSpy",
    userId: "redSpy",
    username: "Red Spy",
    category: question.category,
    preSentence: state.questions.redSpy.preSentence,
    question: question.question,
    word: "Red Fox",
    voteCount: 0,
    approved: false,
    hasVoted: false
  });
});

test("spectators keep their question across seating and contribute answers", async () => {
  const db = { prepare: () => ({ all: async () => ({ results: [] }) }) } as unknown as D1Database;
  const env = { DB: db } as Env;
  const state = codenames.create();
  const spectator = { userId: "spectator", username: "Spectator", isHost: false, isAdmin: false };
  const host = { userId: "a", username: "A", isHost: true, isAdmin: false };
  const context = { connected: new Map([["spectator", "Spectator"]]) };
  assert.equal(await codenames.prepareConnection!(state, spectator.userId, env), true);
  const question = state.questions.spectator;
  assert.ok(codenames.snapshot(state, "spectator", new Set()).myQuestion);
  assert.equal(codenames.handle(state, spectator, { type: "question_answer", word: "spectator word" }, context), "save");
  assert.equal(codenames.handle(state, spectator, { type: "seat", team: "red", role: "operative" }, context), "save");
  assert.equal(codenames.kick!(state, spectator.userId), true);
  assert.deepEqual(state.questions.spectator, question);
  assert.equal(await codenames.prepareConnection!(state, spectator.userId, env), false);
  assert.equal((codenames.snapshot(state, "spectator", new Set()).myQuestion as { answer: string }).answer, "spectator word");
  state.seats = {
    a: { id: "a", username: "A", team: "red", role: "spymaster", order: 0 },
    b: { id: "b", username: "B", team: "red", role: "operative", order: 1 },
    c: { id: "c", username: "C", team: "blue", role: "spymaster", order: 2 },
    d: { id: "d", username: "D", team: "blue", role: "operative", order: 3 }
  };
  state.phase = "draft";
  assert.equal(codenames.handle(state, host, { type: "begin" }, context), "save");
  assert.ok(state.board.some(card => card.word === "spectator word"));
  assert.ok(state.recommendations.some(item => item.id === "spectator" && item.username === "Spectator"));
  assert.equal(codenames.snapshot(state, "spectator", new Set()).myQuestion, null);
  assert.equal(codenames.handle(state, host, { type: "abort" }, context), "save");
  assert.deepEqual(state.questions.spectator, question);
  assert.deepEqual(state.answers, {});
});

test("Woerdgoem recommendation votes are unique and mark words favored at three", async () => {
  const votes = new Set<string>();
  const favored = new Set<string>();
  const db = {
    prepare: (sql: string) => ({
      bind: (...values: string[]) => ({
        sql,
        values,
        first: async () => {
          const [category, wordKey, userId] = values;
          if (sql.includes("COUNT(*)")) {
            return { voteCount: [...votes].filter(value => value.startsWith(`${category}|${wordKey}|`)).length, approved: favored.has(`${category}|${wordKey}`) ? 1 : 0 };
          }
          const key = `${category}|${wordKey}|${userId}`;
          return votes.has(key) ? { userId } : null;
        }
      })
    }),
    batch: async (statements: { sql: string; values: string[] }[]) => {
      for (const statement of statements) {
        const [category, wordKey, userIdOrWord] = statement.values;
        if (statement.sql.includes('INSERT OR IGNORE INTO "favoredWordVotes"')) {
          votes.add(`${category}|${wordKey}|${userIdOrWord}`);
        } else if (statement.sql.includes('INSERT OR IGNORE INTO "favoredWords"')) {
          const count = [...votes].filter(value => value.startsWith(`${category}|${wordKey}|`)).length;
          if (count >= 3) favored.add(`${category}|${wordKey}`);
        }
      }
      return statements.map(() => ({ results: [] }));
    }
  } as unknown as D1Database;
  const env = { DB: db } as unknown as Env;
  const state = codenames.create();
  state.phase = "results";
  state.recommendations = [{
    id: "author",
    userId: "author",
    username: "Author",
    category: "animals",
    preSentence: "next to a",
    question: "Which animal?",
    word: "Red Fox",
    wordKey: normalizeFavoredWord("Red Fox"),
    voteCount: 0,
    votedBy: []
  }];
  state.recommendations.push({ ...state.recommendations[0], id: "other", category: "other", votedBy: [] });
  for (const userId of ["player-1", "player-2", "player-3"]) {
    state.seats[userId] = { id: userId, username: userId, team: "red", role: "operative", order: state.nextOrder++ };
    const message = { type: "recommendation_vote", recommendationId: "author" };
    const actor = { userId, username: userId, isHost: false, isAdmin: false };
    await codenames.prepare?.(state, actor, message, env);
    assert.equal(codenames.handle(state, actor, message, { connected: new Map() }), "save");
  }

  assert.equal(state.recommendations[0].voteCount, 3);
  assert.ok(favored.has(`animals|${normalizeFavoredWord("Red Fox")}`));
  assert.equal(state.recommendations[1].approved, true);
  assert.equal(state.recommendations[1].voteCount, 0);
  assert.deepEqual(state.recommendations[1].votedBy, []);
  const repeat = { type: "recommendation_vote", recommendationId: "author" };
  const actor = { userId: "player-1", username: "player-1", isHost: false, isAdmin: false };
  await codenames.prepare?.(state, actor, repeat, env);
  assert.equal(codenames.handle(state, actor, repeat, { connected: new Map() }), "ignore");
  assert.equal(state.recommendations[0].voteCount, 3);
  assert.deepEqual((codenames.snapshot(state, "player-1", new Set()).recommendations as { approved: boolean; hasVoted: boolean }[])[0], {
    id: "author",
    userId: "author",
    username: "Author",
    category: "animals",
    preSentence: "next to a",
    question: "Which animal?",
    word: "Red Fox",
    voteCount: 3,
    approved: true,
    hasVoted: true
  });

  assert.equal(favoredWordKey("animals", " Red  Fox "), favoredWordKey("animals", "red fox"));
});

test("Woerdgoem shows whether a recommended word is actually favored, including bans and manual additions", () => {
  for (const [voteCount, approved] of [[4, false], [0, true]] as const) {
    const state = codenames.create();
    state.phase = "draft";
    state.seats = {
      a: { id: "a", username: "A", team: "red", role: "spymaster", order: 0 },
      b: { id: "b", username: "B", team: "red", role: "operative", order: 1 },
      c: { id: "c", username: "C", team: "blue", role: "spymaster", order: 2 },
      d: { id: "d", username: "D", team: "blue", role: "operative", order: 3 }
    };
    state.questions.a = { category: "animals", preSentence: "", question: "Name one" };
    state.answers.a = "Blue Moon";
    state.voteStatuses[favoredWordKey("animals", "Blue Moon")] = { voteCount, approved, votedBy: [] };
    assert.equal(codenames.handle(state, { userId: "a", username: "A", isHost: true, isAdmin: false }, { type: "begin" }, { connected: new Map() }), "save");
    state.phase = "results";
    assert.equal((codenames.snapshot(state, "a", new Set()).recommendations as { approved: boolean }[])[0].approved, approved);
  }
});

test("a player can ask for a new question any number of times until answering", () => {
  const state = codenames.create();
  const context = { connected: new Map([["p", "P"]]) };
  const player = { userId: "p", username: "P", isHost: false, isAdmin: false };
  assert.equal(codenames.handle(state, player, { type: "question_new" }, context), "ignore", "there is no question yet");
  state.questions.p = { category: "animals", preSentence: "", question: "Name one" };
  for (let press = 0; press < 20; press++) {
    const before = state.questions.p.category;
    assert.equal(codenames.handle(state, player, { type: "question_new" }, context), "save");
    assert.notEqual(state.questions.p.category, before);
  }
  assert.equal(codenames.handle(state, player, { type: "question_answer", word: "word" }, context), "save");
  const answered = state.questions.p;
  assert.equal(codenames.handle(state, player, { type: "question_new" }, context), "ignore");
  assert.deepEqual(state.questions.p, answered);
  delete state.answers.p;
  state.phase = "playing";
  assert.equal(codenames.handle(state, player, { type: "question_new" }, context), "ignore");
  assert.deepEqual(state.questions.p, answered);
});
