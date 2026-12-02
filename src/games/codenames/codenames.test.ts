import assert from "node:assert/strict";
import test from "node:test";
import { codenames, TURN_MS } from "./index";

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
