import assert from "node:assert/strict";
import test from "node:test";
import type { Actor } from "../types";
import { waarLigtDatLand } from "./index";
import { COUNTRIES } from "./countries";
import { COUNTRY_NAMES_EN } from "./country-names-en";
import { QUESTIONS_EN } from "./questions-en";
import { QUESTIONS } from "./questions";
import { DISPLAY_VIEWER } from "../../viewer";

const host: Actor = { userId: "host", username: "Host", isHost: true, isAdmin: false };
const guest: Actor = { userId: "guest", username: "Guest", isHost: false, isAdmin: false };
const context = { connected: new Map<string, string>() };

test("the game is listed as Plenet", () => {
  assert.equal(waarLigtDatLand.info.name, "Plenet");
  assert.equal(waarLigtDatLand.perViewer, true);
});

test("the active player's bounded globe view is shared and persists when committed", () => {
  const state = waarLigtDatLand.create();
  const view = { type: "globeView", longitude: 43, latitude: -30, zoom: 2.5 };
  assert.equal(waarLigtDatLand.handle(state, host, view, context), "ignore");
  waarLigtDatLand.handle(state, host, { type: "join" }, context);
  waarLigtDatLand.handle(state, guest, { type: "join" }, context);
  waarLigtDatLand.handle(state, host, { type: "start" }, context);
  for (const step of ["draw", "guess", "trivia", "answer", "turnComplete"] as const) {
    state.step = step;
    assert.equal(waarLigtDatLand.handle(state, host, view, context), "volatile");
    const snapshot = waarLigtDatLand.snapshot(state, DISPLAY_VIEWER, new Set([host.userId, guest.userId]));
    assert.deepEqual(snapshot.globeView, { longitude: 43, latitude: -30, zoom: 2.5 });
  }
  assert.equal(waarLigtDatLand.handle(state, guest, { ...view, longitude: 90 }, context), "ignore");
  assert.equal(waarLigtDatLand.handle(state, { ...guest, userId: DISPLAY_VIEWER }, view, context), "ignore");
  assert.equal(waarLigtDatLand.handle(state, host, { ...view, commit: true }, context), "save");
  state.turnIndex++;
  assert.equal(waarLigtDatLand.handle(state, host, view, context), "ignore");
  assert.equal(waarLigtDatLand.handle(state, guest, { ...view, longitude: -180, latitude: 85, zoom: 100 }, context), "volatile");
  assert.deepEqual(state.globeView, { longitude: -180, latitude: 85, zoom: 100 });
  state.phase = "results";
  assert.equal(waarLigtDatLand.handle(state, guest, view, context), "ignore");
});

test("invalid globe updates are rejected without changing the last view", () => {
  const state = waarLigtDatLand.create();
  waarLigtDatLand.handle(state, host, { type: "join" }, context);
  waarLigtDatLand.handle(state, host, { type: "start" }, context);
  const valid = { type: "globeView", longitude: 0, latitude: 0, zoom: 1 };
  for (const invalid of [
    { longitude: NaN }, { longitude: Infinity }, { longitude: 181 }, { longitude: -181 },
    { latitude: -86 }, { latitude: 86 }, { latitude: "0" },
    { zoom: 0.99 }, { zoom: 101 }, { zoom: null }, { commit: "true" }
  ]) {
    assert.deepEqual(waarLigtDatLand.handle(state, host, { ...valid, ...invalid }, context), { error: "Choose a valid globe view." });
    assert.deepEqual(state.globeView, { longitude: 0, latitude: 0, zoom: 1 });
  }
});

test("old saved matches initialize their globe view without changing existing valid views", () => {
  const state = waarLigtDatLand.create();
  Reflect.deleteProperty(state, "globeView");
  waarLigtDatLand.migrate!(state);
  assert.deepEqual(state.globeView, { longitude: 0, latitude: 0, zoom: 1 });
  state.globeView = { longitude: 25, latitude: -10, zoom: 3 };
  waarLigtDatLand.migrate!(state);
  assert.deepEqual(state.globeView, { longitude: 25, latitude: -10, zoom: 3 });
  state.globeView.zoom = Infinity;
  waarLigtDatLand.migrate!(state);
  assert.deepEqual(state.globeView, { longitude: 0, latitude: 0, zoom: 1 });
});

test("English country and trivia translations cover every country and preserve question types", () => {
  assert.deepEqual(Object.keys(COUNTRIES).filter(countryId => !COUNTRY_NAMES_EN[countryId]), []);
  assert.deepEqual(Object.keys(QUESTIONS_EN).sort(), Object.keys(QUESTIONS).sort());
  for (const [countryId, translations] of Object.entries(QUESTIONS_EN)) {
    const dutchQuestions = QUESTIONS[countryId]!.questions;
    assert.equal(translations.length, dutchQuestions.length);
    translations.forEach(([question, answer, explanation], category) => {
      assert.ok(question.length > 0);
      assert.ok(answer.length > 0);
      assert.ok(explanation.length > 0, `${countryId} category ${category + 1} has no explanation`);
      assert.ok(!answer.includes("("), `${countryId} category ${category + 1} answer is not simple`);
      const englishTrueFalse = /^Is it true\b/.test(question) && /^(True|False)/.test(answer);
      const { question: dutchQuestion, answer: dutchAnswer, explanation: dutchExplanation } = dutchQuestions[category]!;
      assert.ok(dutchExplanation.length > 0, `${countryId} category ${category + 1} has no Dutch explanation`);
      assert.ok(!dutchAnswer.includes("("), `${countryId} category ${category + 1} Dutch answer is not simple`);
      const dutchTrueFalse = /^Klopt het\b/.test(dutchQuestion) && /^(Waar|Niet waar)/.test(dutchAnswer);
      assert.equal(englishTrueFalse, dutchTrueFalse, `${countryId} category ${category + 1}`);
    });
  }
});

function withRandom<T>(value: number, run: () => T): T {
  const original = Math.random;
  Math.random = () => value;
  try {
    return run();
  } finally {
    Math.random = original;
  }
}

test("country guess and trivia scoring finish with a private target and a result", () => {
  withRandom(0.25, () => {
    const state = waarLigtDatLand.create();
    assert.equal(waarLigtDatLand.handle(state, host, { type: "join" }, context), "save");
    assert.equal(waarLigtDatLand.handle(state, host, { type: "setOptions", roundsPerPlayer: 1 }, context), "save");
    assert.equal(waarLigtDatLand.handle(state, host, { type: "start" }, context), "save");
    assert.equal(waarLigtDatLand.handle(state, host, { type: "draw" }, context), "save");

    const target = state.targetId!;
    waarLigtDatLand.handle(state, host, { type: "globeView", longitude: 30, latitude: 10, zoom: 2 }, context);
    const snapshot = waarLigtDatLand.snapshot(state, host.userId, new Set([host.userId]));
    assert.equal(snapshot.revealedCountryId, null);
    assert.equal("targetId" in snapshot, false);
    const display = waarLigtDatLand.snapshot(state, DISPLAY_VIEWER, new Set([host.userId]));
    assert.deepEqual(display.globeView, { longitude: 30, latitude: 10, zoom: 2 });
    assert.equal(display.revealedCountryId, null);
    assert.equal("targetId" in display, false);

    const wrongCountry = Object.keys(COUNTRIES).find(countryId => countryId !== target)!;
    assert.equal(waarLigtDatLand.handle(state, host, { type: "guess", countryId: wrongCountry }, context), "save");
    const duplicateGuess = waarLigtDatLand.handle(state, host, { type: "guess", countryId: wrongCountry }, context);
    assert.equal(typeof duplicateGuess, "object");
    if (typeof duplicateGuess === "object") assert.match(duplicateGuess.error, /already guessed/);
    assert.equal(waarLigtDatLand.handle(state, host, { type: "guess", countryId: target }, context), "save");
    assert.equal(state.players.host.score, 2);

    const question = state.trivia!;
    assert.equal(question.questionEn, QUESTIONS_EN[target]?.[question.category]?.[0]);
    assert.equal(question.answerEn, QUESTIONS_EN[target]?.[question.category]?.[1]);
    assert.equal(question.explanationEn, QUESTIONS_EN[target]?.[question.category]?.[2]);
    assert.ok(question.explanation.length > 0);
    if (question.trueFalse) {
      assert.equal(state.step, "answer");
      const reviewerSnapshot = waarLigtDatLand.snapshot(state, host.userId, new Set([host.userId]));
      assert.equal(reviewerSnapshot.trivia?.answer, question.answer);
      assert.equal(reviewerSnapshot.trivia?.explanation, question.explanation);
      assert.equal(reviewerSnapshot.reviewerId, host.userId);
      assert.equal(state.players.host.score, 2);
      assert.equal(waarLigtDatLand.handle(state, host, { type: "grade", correct: question.answer.startsWith("Waar") }, context), "save");
      const answerSnapshot = waarLigtDatLand.snapshot(state, host.userId, new Set([host.userId]));
      assert.equal(answerSnapshot.step, "turnComplete");
      assert.equal(answerSnapshot.trivia?.answer, question.answer);
      assert.equal(answerSnapshot.trivia?.questionEn, question.questionEn);
      assert.equal(answerSnapshot.trivia?.answerEn, question.answerEn);
      assert.equal(answerSnapshot.trivia?.explanation, question.explanation);
      assert.equal(answerSnapshot.trivia?.explanationEn, question.explanationEn);
      assert.equal(answerSnapshot.trivia?.response, question.answer.startsWith("Waar"));
      assert.equal(answerSnapshot.trivia?.correct, true);
      assert.equal(answerSnapshot.reviewerId, null);
      assert.equal(waarLigtDatLand.handle(state, host, { type: "grade", correct: true }, context), "ignore");
    } else {
      assert.equal(state.step, "answer");
      const answerSnapshot = waarLigtDatLand.snapshot(state, host.userId, new Set([host.userId]));
      assert.equal(answerSnapshot.trivia?.answer, question.answer);
      assert.equal(answerSnapshot.trivia?.answerEn, question.answerEn);
      assert.equal(answerSnapshot.trivia?.explanation, question.explanation);
      assert.equal(answerSnapshot.trivia?.explanationEn, question.explanationEn);
      assert.equal(answerSnapshot.reviewerId, host.userId);
      assert.equal(waarLigtDatLand.handle(state, host, { type: "grade", correct: true }, context), "save");
    }

    assert.equal(state.players.host.score, 3);
    assert.equal(waarLigtDatLand.handle(state, host, { type: "next" }, context), "save");
    assert.equal(state.phase, "results");
    assert.deepEqual(waarLigtDatLand.takeResult(state)?.players, [{
      userId: "host",
      role: "player",
      won: true,
      score: 3,
      extra: 1,
      guesses: 1
    }]);
    assert.equal(waarLigtDatLand.takeResult(state), null);
    assert.equal(waarLigtDatLand.botMove(state, "bot-1"), null);
  });
});

test("question draws can select both true/false and open-ended trivia", () => {
  for (const [randomValue, expectedTrueFalse] of [[0.1, true], [0.9, false]] as const) {
    withRandom(randomValue, () => {
      const state = waarLigtDatLand.create();
      waarLigtDatLand.handle(state, host, { type: "join" }, context);
      waarLigtDatLand.handle(state, host, { type: "setOptions", roundsPerPlayer: 1 }, context);
      waarLigtDatLand.handle(state, host, { type: "start" }, context);
      waarLigtDatLand.handle(state, host, { type: "draw" }, context);
      waarLigtDatLand.handle(state, host, { type: "guess", countryId: state.targetId }, context);
      assert.equal(state.trivia?.trueFalse, expectedTrueFalse);
    });
  }
});

test("saved Dutch and English question edits are used for new Plenet matches", () => {
  withRandom(0.1, () => {
    const state = waarLigtDatLand.create();
    waarLigtDatLand.handle(state, host, { type: "join" }, context);
    waarLigtDatLand.handle(state, host, { type: "setOptions", roundsPerPlayer: 1 }, context);
    waarLigtDatLand.handle(state, host, { type: "start" }, context);
    state.deck = ["NLD"];
    state.questionOverrides = {
      NLD: {
        nl: { 1: { question: "Klopt het dat deze Nederlandse tekst gewijzigd is?", explanation: "Nederlandse testuitleg." } },
        en: { 1: { question: "Is it true that this English text was changed?", explanation: "English test explanation." } }
      }
    };
    waarLigtDatLand.handle(state, host, { type: "draw" }, context);
    waarLigtDatLand.handle(state, host, { type: "guess", countryId: "NLD" }, context);

    assert.equal(state.trivia?.question, "Klopt het dat deze Nederlandse tekst gewijzigd is?");
    assert.equal(state.trivia?.questionEn, "Is it true that this English text was changed?");
    assert.equal(state.trivia?.answer, "Niet waar");
    assert.equal(state.trivia?.explanation, "Nederlandse testuitleg.");
    assert.equal(state.trivia?.explanationEn, "English test explanation.");
  });
});

test("countries missing one trivia type receive a translated geography fallback", () => {
  const noTrueFalse = Object.keys(QUESTIONS).find(countryId =>
    !QUESTIONS[countryId]!.questions.some(({ question, answer }) =>
      question.startsWith("Klopt het") && /^(Waar|Niet waar)/.test(answer)
    )
  );
  const noOpenQuestion = Object.keys(QUESTIONS).find(countryId =>
    QUESTIONS[countryId]!.questions.every(({ question, answer }) =>
      question.startsWith("Klopt het") && /^(Waar|Niet waar)/.test(answer)
    )
  );
  assert.ok(noTrueFalse);
  assert.ok(noOpenQuestion);

  for (const [countryId, randomValue, expectedTrueFalse] of [
    [noTrueFalse, 0.1, true],
    [noOpenQuestion, 0.9, false]
  ] as const) {
    withRandom(randomValue, () => {
      const state = waarLigtDatLand.create();
      waarLigtDatLand.handle(state, host, { type: "join" }, context);
      waarLigtDatLand.handle(state, host, { type: "setOptions", roundsPerPlayer: 1 }, context);
      waarLigtDatLand.handle(state, host, { type: "start" }, context);
      state.deck = [countryId];
      waarLigtDatLand.handle(state, host, { type: "draw" }, context);
      waarLigtDatLand.handle(state, host, { type: "guess", countryId }, context);
      assert.equal(state.trivia?.trueFalse, expectedTrueFalse);
      assert.equal(state.trivia?.category, 5);
      assert.ok(state.trivia?.questionEn);
      assert.ok(state.trivia?.answerEn);
      assert.ok(state.trivia?.explanation);
      assert.ok(state.trivia?.explanationEn);
    });
  }
});

test("the next connected player immediately sees and reviews an open answer", () => {
  withRandom(0.9, () => {
    const state = waarLigtDatLand.create();
    waarLigtDatLand.handle(state, host, { type: "join" }, context);
    waarLigtDatLand.handle(state, guest, { type: "join" }, context);
    state.players.guest!.connected = false;
    const connectedContext = {
      connected: new Map([
        [host.userId, host.username],
        [guest.userId, guest.username]
      ])
    };
    waarLigtDatLand.handle(state, host, { type: "setOptions", roundsPerPlayer: 1 }, context);
    waarLigtDatLand.handle(state, host, { type: "start" }, context);
    state.deck = ["NLD"];
    waarLigtDatLand.handle(state, host, { type: "draw" }, context);
    waarLigtDatLand.handle(state, host, { type: "guess", countryId: state.targetId }, context);

    const question = state.trivia!;
    assert.equal(question.trueFalse, false);
    assert.equal(state.step, "answer");
    const connected = new Set([host.userId, guest.userId]);
    const reviewerSnapshot = waarLigtDatLand.snapshot(state, guest.userId, connected);
    assert.equal(reviewerSnapshot.reviewerId, guest.userId);
    assert.equal(reviewerSnapshot.trivia?.answer, question.answer);
    assert.equal(reviewerSnapshot.trivia?.answerEn, question.answerEn);
    assert.equal(reviewerSnapshot.trivia?.explanation, question.explanation);
    assert.equal(reviewerSnapshot.trivia?.explanationEn, question.explanationEn);
    assert.equal(reviewerSnapshot.trivia?.response, null);
    for (const viewerId of [host.userId, "spectator", DISPLAY_VIEWER]) {
      const hidden = waarLigtDatLand.snapshot(state, viewerId, connected);
      assert.equal(hidden.trivia?.answer, null, `${viewerId} must not see the answer before grading`);
      assert.equal(hidden.trivia?.answerEn, null, `${viewerId} must not see the English answer before grading`);
      assert.equal(hidden.trivia?.explanation, null, `${viewerId} must not see the explanation before grading`);
      assert.equal(hidden.trivia?.explanationEn, null, `${viewerId} must not see the English explanation before grading`);
    }
    assert.equal(waarLigtDatLand.handle(state, host, { type: "revealAnswer" }, context), "ignore");
    assert.equal(state.step, "answer");
    assert.equal(waarLigtDatLand.handle(state, host, { type: "grade", correct: true }, connectedContext), "ignore");
    assert.equal(state.players.host.score, 3);
    assert.equal(waarLigtDatLand.handle(state, guest, { type: "grade", correct: true }, connectedContext), "save");
    assert.equal(state.players.host.score, 4);
    for (const viewerId of [host.userId, guest.userId, "spectator", DISPLAY_VIEWER]) {
      const revealed = waarLigtDatLand.snapshot(state, viewerId, connected);
      assert.equal(revealed.step, "turnComplete");
      assert.equal(revealed.trivia?.answer, question.answer);
      assert.equal(revealed.trivia?.answerEn, question.answerEn);
      assert.equal(revealed.trivia?.explanation, question.explanation);
      assert.equal(revealed.trivia?.explanationEn, question.explanationEn);
    }
    assert.equal(waarLigtDatLand.handle(state, guest, { type: "next" }, context), "ignore");
    assert.equal(waarLigtDatLand.handle(state, host, { type: "next" }, context), "save");
    assert.equal(waarLigtDatLand.handle(state, guest, { type: "grade", correct: false }, context), "ignore");
  });
});

test("rejected open answers are also revealed to all viewers after grading", () => {
  withRandom(0.9, () => {
    const state = waarLigtDatLand.create();
    waarLigtDatLand.handle(state, host, { type: "join" }, context);
    waarLigtDatLand.handle(state, guest, { type: "join" }, context);
    const connectedContext = {
      connected: new Map([
        [host.userId, host.username],
        [guest.userId, guest.username]
      ])
    };
    waarLigtDatLand.handle(state, host, { type: "setOptions", roundsPerPlayer: 1 }, context);
    waarLigtDatLand.handle(state, host, { type: "start" }, context);
    state.deck = ["NLD"];
    waarLigtDatLand.handle(state, host, { type: "draw" }, context);
    waarLigtDatLand.handle(state, host, { type: "guess", countryId: "NLD" }, context);
    const question = state.trivia!;
    assert.equal(state.step, "answer");
    assert.equal(waarLigtDatLand.handle(state, guest, { type: "grade", correct: false }, connectedContext), "save");

    for (const viewerId of [host.userId, guest.userId, "spectator", DISPLAY_VIEWER]) {
      const snapshot = waarLigtDatLand.snapshot(state, viewerId, new Set([host.userId, guest.userId]));
      assert.equal(snapshot.trivia?.correct, false);
      assert.equal(snapshot.trivia?.answer, question.answer);
      assert.equal(snapshot.trivia?.explanation, question.explanation);
    }
    assert.equal(waarLigtDatLand.handle(state, host, { type: "next" }, context), "save");
  });
});

test("legacy open-question reveal actions still route review to the next connected player", () => {
  const state = waarLigtDatLand.create();
  waarLigtDatLand.handle(state, host, { type: "join" }, context);
  waarLigtDatLand.handle(state, guest, { type: "join" }, context);
  waarLigtDatLand.handle(state, host, { type: "start" }, context);
  state.step = "trivia";
  state.trivia = {
    category: 0,
    question: "Question?",
    questionEn: null,
    answer: "Answer",
    answerEn: null,
    explanation: "Explanation",
    explanationEn: null,
    trueFalse: false
  };
  assert.equal(waarLigtDatLand.handle(state, host, { type: "revealAnswer" }, context), "save");
  assert.equal(state.step, "answer");
  const reviewerSnapshot = waarLigtDatLand.snapshot(state, guest.userId, new Set([host.userId, guest.userId]));
  assert.equal(reviewerSnapshot.reviewerId, guest.userId);
  assert.equal(reviewerSnapshot.trivia?.answer, "Answer");
});

test("legacy open-question review steps migrate to immediate reviewer display", () => {
  const state = waarLigtDatLand.create();
  state.phase = "playing";
  state.step = "trivia";
  state.trivia = {
    category: 0,
    question: "Question?",
    questionEn: null,
    answer: "Answer",
    answerEn: null,
    explanation: "Explanation",
    explanationEn: null,
    trueFalse: false
  };
  waarLigtDatLand.migrate?.(state);
  assert.equal(state.step, "answer");
});

test("legacy true/false questions migrate to reviewer-controlled answer phase", () => {
  const state = waarLigtDatLand.create();
  waarLigtDatLand.handle(state, host, { type: "join" }, context);
  waarLigtDatLand.handle(state, guest, { type: "join" }, context);
  waarLigtDatLand.handle(state, host, { type: "start" }, context);
  state.step = "trivia";
  state.trivia = {
    category: 0,
    question: "Question?",
    questionEn: null,
    answer: "Waar",
    answerEn: "True",
    explanation: "Explanation",
    explanationEn: null,
    trueFalse: true
  };

  waarLigtDatLand.migrate?.(state);
  assert.equal(state.step, "answer");
  assert.equal(state.trueFalseReviewPending, true);
  assert.equal(state.triviaResponse, null);
  const connected = new Set([host.userId, guest.userId]);
  const reviewerSnapshot = waarLigtDatLand.snapshot(state, guest.userId, connected);
  assert.equal(reviewerSnapshot.reviewerId, guest.userId);
  assert.equal(reviewerSnapshot.trivia?.answer, "Waar");
  assert.equal(waarLigtDatLand.snapshot(state, host.userId, connected).trivia?.answer, null);
});

test("true/false questions reveal the key to the next connected reviewer who records the spoken response", () => {
  withRandom(0.1, () => {
    const state = waarLigtDatLand.create();
    waarLigtDatLand.handle(state, host, { type: "join" }, context);
    waarLigtDatLand.handle(state, guest, { type: "join" }, context);
    waarLigtDatLand.handle(state, host, { type: "setOptions", roundsPerPlayer: 1 }, context);
    waarLigtDatLand.handle(state, host, { type: "start" }, context);
    state.deck = ["NLD"];
    waarLigtDatLand.handle(state, host, { type: "draw" }, context);
    waarLigtDatLand.handle(state, host, { type: "guess", countryId: state.targetId }, context);
    assert.equal(state.trivia?.trueFalse, true);

    const connected = new Set([host.userId, guest.userId]);
    const connectedContext = {
      connected: new Map([
        [host.userId, host.username],
        [guest.userId, guest.username]
      ])
    };
    const response = state.trivia!.answer.startsWith("Waar");
    const scoreBefore = state.players.host.score;
    assert.equal(state.step, "answer");
    assert.equal(state.trueFalseReviewPending, true);
    assert.equal(state.triviaResponse, null);
    assert.equal(state.players.host.score, scoreBefore);
    assert.equal(state.triviaAnswerRevealed, false);

    const reviewerSnapshot = waarLigtDatLand.snapshot(state, guest.userId, connected);
    assert.equal(reviewerSnapshot.reviewerId, guest.userId);
    assert.equal(reviewerSnapshot.trivia?.response, null);
    assert.equal(reviewerSnapshot.trivia?.answer, state.trivia?.answer);
    assert.equal(reviewerSnapshot.trivia?.explanation, state.trivia?.explanation);
    for (const viewerId of [host.userId, "spectator", DISPLAY_VIEWER]) {
      const hidden = waarLigtDatLand.snapshot(state, viewerId, connected);
      assert.equal(hidden.trivia?.answer, null);
      assert.equal(hidden.trivia?.answerEn, null);
      assert.equal(hidden.trivia?.explanation, null);
      assert.equal(hidden.trivia?.explanationEn, null);
      assert.equal(hidden.trivia?.response, null);
    }

    assert.equal(waarLigtDatLand.handle(state, host, { type: "answer", correct: response }, context), "ignore");
    assert.equal(waarLigtDatLand.handle(state, host, { type: "grade", correct: true }, connectedContext), "ignore");
    assert.equal(waarLigtDatLand.handle(state, guest, { type: "grade", correct: response }, connectedContext), "save");
    assert.equal(state.step, "turnComplete");
    assert.equal(state.triviaCorrect, true);
    assert.equal(state.triviaResponse, response);
    assert.equal(state.triviaAnswerRevealed, true);
    assert.equal(state.players.host.score, scoreBefore + 1);
    for (const viewerId of [host.userId, guest.userId, "spectator", DISPLAY_VIEWER]) {
      const revealed = waarLigtDatLand.snapshot(state, viewerId, connected);
      assert.equal(revealed.trivia?.answer, state.trivia?.answer);
      assert.equal(revealed.trivia?.explanation, state.trivia?.explanation);
    }
  });
});

test("a reviewer can reject a wrong true/false response without awarding a point", () => {
  withRandom(0.1, () => {
    const state = waarLigtDatLand.create();
    waarLigtDatLand.handle(state, host, { type: "join" }, context);
    waarLigtDatLand.handle(state, guest, { type: "join" }, context);
    waarLigtDatLand.handle(state, host, { type: "setOptions", roundsPerPlayer: 1 }, context);
    waarLigtDatLand.handle(state, host, { type: "start" }, context);
    state.deck = ["NLD"];
    waarLigtDatLand.handle(state, host, { type: "draw" }, context);
    waarLigtDatLand.handle(state, host, { type: "guess", countryId: state.targetId }, context);
    const correctResponse = state.trivia!.answer.startsWith("Waar");
    const scoreBefore = state.players.host.score;
    const connectedContext = {
      connected: new Map([
        [host.userId, host.username],
        [guest.userId, guest.username]
      ])
    };

    assert.equal(waarLigtDatLand.handle(state, guest, { type: "grade", correct: !correctResponse }, connectedContext), "save");
    assert.equal(state.step, "turnComplete");
    assert.equal(state.triviaCorrect, false);
    assert.equal(state.players.host.score, scoreBefore);
  });
});

test("the active player can review a true/false answer when no other player is connected", () => {
  withRandom(0.1, () => {
    const state = waarLigtDatLand.create();
    waarLigtDatLand.handle(state, host, { type: "join" }, context);
    waarLigtDatLand.handle(state, host, { type: "setOptions", roundsPerPlayer: 1 }, context);
    waarLigtDatLand.handle(state, host, { type: "start" }, context);
    state.deck = ["NLD"];
    waarLigtDatLand.handle(state, host, { type: "draw" }, context);
    waarLigtDatLand.handle(state, host, { type: "guess", countryId: state.targetId }, context);
    const correctResponse = state.trivia!.answer.startsWith("Waar");
    const connectedContext = { connected: new Map([[host.userId, host.username]]) };

    const reviewerSnapshot = waarLigtDatLand.snapshot(state, host.userId, new Set([host.userId]));
    assert.equal(reviewerSnapshot.reviewerId, host.userId);
    assert.equal(reviewerSnapshot.trivia?.answer, state.trivia?.answer);
    assert.equal(waarLigtDatLand.handle(state, host, { type: "grade", correct: correctResponse }, connectedContext), "save");
    assert.equal(state.players.host.score, 4);
  });
});

test("a saved true/false answer from the previous review flow is resolved once", () => {
  withRandom(0.1, () => {
    const state = waarLigtDatLand.create();
    waarLigtDatLand.handle(state, host, { type: "join" }, context);
    waarLigtDatLand.handle(state, guest, { type: "join" }, context);
    waarLigtDatLand.handle(state, host, { type: "setOptions", roundsPerPlayer: 1 }, context);
    waarLigtDatLand.handle(state, host, { type: "start" }, context);
    state.deck = ["NLD"];
    waarLigtDatLand.handle(state, host, { type: "draw" }, context);
    waarLigtDatLand.handle(state, host, { type: "guess", countryId: state.targetId }, context);
    assert.equal(state.trivia?.trueFalse, true);

    state.triviaResponse = state.trivia!.answer.startsWith("Waar");
    state.triviaAnswerRevealed = true;
    state.step = "answer";
    Reflect.deleteProperty(state, "trueFalseReviewPending");
    waarLigtDatLand.migrate?.(state);
    const scoreBefore = state.players.host.score;
    assert.equal(waarLigtDatLand.handle(state, host, { type: "globeView", longitude: 1, latitude: 2, zoom: 3 }, context), "volatile");
    assert.equal(state.step, "answer");
    assert.equal(state.players.host.score, scoreBefore);
    assert.equal(waarLigtDatLand.handle(state, guest, { type: "grade", correct: false }, context), "save");
    assert.equal(state.step, "turnComplete");
    assert.equal(state.triviaCorrect, true);
    assert.equal(state.players.host.score, scoreBefore + 1);
    assert.equal(waarLigtDatLand.handle(state, host, { type: "next" }, context), "save");
    assert.equal(state.triviaCorrect, null);
    assert.equal(state.players.host.score, scoreBefore + 1);
  });
});

test("only the active joined player can act and socket disconnect never removes the seat", () => {
  const state = waarLigtDatLand.create();
  assert.equal(waarLigtDatLand.openSpots(state, "bot-1").length, 1);
  assert.equal(waarLigtDatLand.handle(state, host, { type: "join" }, context), "save");
  assert.equal(waarLigtDatLand.handle(state, guest, { type: "join" }, context), "save");
  assert.equal(waarLigtDatLand.handle(state, host, { type: "start" }, context), "save");
  assert.equal(waarLigtDatLand.handle(state, host, { type: "draw" }, context), "save");

  const target = state.targetId!;
  assert.equal(waarLigtDatLand.handle(state, guest, { type: "guess", countryId: target }, context), "ignore");
  assert.equal(waarLigtDatLand.disconnect(state, host.userId), false);
  assert.deepEqual([...waarLigtDatLand.participants(state)], ["host", "guest"]);
  assert.equal(state.turnIndex, 0);
  assert.equal(waarLigtDatLand.connect(state, host.userId), false);
  assert.equal(state.players.host.connected, true);
  assert.equal(waarLigtDatLand.openSpots(state, "bot-1").length, 0);
});

test("the host can quit an active game and return all players to the lobby", () => {
  const state = waarLigtDatLand.create();
  waarLigtDatLand.handle(state, host, { type: "join" }, context);
  waarLigtDatLand.handle(state, guest, { type: "join" }, context);
  waarLigtDatLand.handle(state, host, { type: "start" }, context);
  state.deck = ["NLD"];
  waarLigtDatLand.handle(state, host, { type: "draw" }, context);
  waarLigtDatLand.handle(state, host, { type: "guess", countryId: "NLD" }, context);
  assert.equal(state.players.host.score, 3);

  assert.equal(waarLigtDatLand.handle(state, guest, { type: "exit" }, context), "ignore");
  assert.equal(state.phase, "playing");
  assert.equal(waarLigtDatLand.handle(state, host, { type: "exit" }, context), "save");

  assert.equal(state.phase, "lobby");
  assert.equal(state.step, "draw");
  assert.equal(state.turnIndex, 0);
  assert.deepEqual(state.deck, []);
  assert.equal(state.targetId, null);
  assert.equal(state.trivia, null);
  assert.equal(state.players.host.score, 0);
  assert.equal(state.players.host.countriesFound, 0);
  assert.deepEqual([...waarLigtDatLand.participants(state)], ["host", "guest"]);
  assert.equal(waarLigtDatLand.takeResult(state), null);
});

test("the third wrong guess still starts trivia, which can earn a point without location points", () => {
  for (const randomValue of [0.1, 0.9]) {
    withRandom(randomValue, () => {
      const state = waarLigtDatLand.create();
      waarLigtDatLand.handle(state, host, { type: "join" }, context);
      waarLigtDatLand.handle(state, guest, { type: "join" }, context);
      waarLigtDatLand.handle(state, host, { type: "setOptions", roundsPerPlayer: 1 }, context);
      waarLigtDatLand.handle(state, host, { type: "start" }, context);
      state.deck = ["NLD"];
      waarLigtDatLand.handle(state, host, { type: "draw" }, context);

      const wrongCountries = Object.keys(COUNTRIES).filter(countryId => countryId !== state.targetId).slice(0, 3);
      for (const countryId of wrongCountries) {
        assert.equal(waarLigtDatLand.handle(state, host, { type: "guess", countryId }, context), "save");
      }

      assert.equal(state.players.host.score, 0);
      assert.equal(state.players.host.countriesFound, 0);
      assert.equal(state.step, "answer");
      assert.ok(state.trivia);
      assert.equal(state.trivia.trueFalse, randomValue < 0.5);
      assert.equal(state.trueFalseReviewPending, state.trivia.trueFalse);

      const connected = new Set([host.userId, guest.userId]);
      const activeSnapshot = waarLigtDatLand.snapshot(state, host.userId, connected);
      const reviewerSnapshot = waarLigtDatLand.snapshot(state, guest.userId, connected);
      assert.equal(activeSnapshot.revealedCountryId, state.targetId);
      assert.equal(activeSnapshot.trivia?.question, state.trivia.question);
      assert.equal(activeSnapshot.trivia?.answer, null);
      assert.equal(reviewerSnapshot.reviewerId, guest.userId);
      assert.equal(reviewerSnapshot.trivia?.answer, state.trivia.answer);

      const correctResponse = state.trivia.trueFalse
        ? state.trivia.answer.startsWith("Waar")
        : true;
      const connectedContext = {
        connected: new Map([
          [host.userId, host.username],
          [guest.userId, guest.username]
        ])
      };
      assert.equal(waarLigtDatLand.handle(state, guest, { type: "grade", correct: correctResponse }, connectedContext), "save");
      assert.equal(state.step, "turnComplete");
      assert.equal(state.players.host.score, 1);
      assert.equal(state.players.host.correctTrivia, 1);
      assert.equal(waarLigtDatLand.snapshot(state, host.userId, connected).trivia?.answer, state.trivia.answer);
    });
  }
});
