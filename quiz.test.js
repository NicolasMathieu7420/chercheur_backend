/**
 * @jest-environment node
 */
require("dotenv").config();
const request = require("supertest");
const mongoose = require("mongoose");
const uid2 = require("uid2");
const app = require("./app");
const Users = require("./models/users");
const Results = require("./models/results");
const Questions = require("./models/questions");
const Proposals = require("./models/proposals");
const connectDB = require("./models/connection");
jest.setTimeout(30000);

// Utilisateur de test : les routes le retrouvent en base grâce à son token
const token = uid2(32);
const userID = new mongoose.Types.ObjectId().toString();
const OBJECT_ID = /^[a-f0-9]{24}$/;

beforeAll(async () => {
  await connectDB();
  await Users.create({
    _id: userID,
    username: "JestQuiz",
    email: `jest.quiz.${userID}@test.com`,
    token,
  });
});

afterAll(async () => {
  // Supprime tout ce que les tests ont créé en base
  const results = await Results.find({ user: userID });
  const resultIds = results.map((r) => r._id);
  const questions = await Questions.find({ result: { $in: resultIds } });
  await Proposals.deleteMany({ question: { $in: questions.map((q) => q._id) } });
  await Questions.deleteMany({ result: { $in: resultIds } });
  await Results.deleteMany({ user: userID });
  await Users.deleteOne({ _id: userID });

  // app.js ouvre une connexion MongoDB à l'import : on la ferme pour que Jest se termine
  await mongoose.connection.close();
});

// Vérifie la structure commune aux deux routes
function expectQuizStructure(body, category) {
  expect(body.result).toBe(true);
  expect(body.resultId).toMatch(OBJECT_ID);
  expect(Array.isArray(body.quiz.questions)).toBe(true);
  expect(body.quiz.questions).toHaveLength(5);

  const intitulates = new Set();
  body.quiz.questions.forEach((question, i) => {
    expect(question._id).toMatch(OBJECT_ID);
    expect(question.number).toBe(i + 1);
    expect(question.category).toBe(category);
    expect(typeof question.intitulate).toBe("string");
    expect(question).toHaveProperty("image");
    expect(Array.isArray(question.answers)).toBe(true);
    // Le subject (= la bonne réponse) ne doit pas être renvoyé
    expect(question).not.toHaveProperty("subject");

    // Une seule bonne réponse, pas de doublon
    const good = question.answers.filter((a) => a.isGoodAnswer);
    expect(good).toHaveLength(1);
    const labels = question.answers.map((a) => a.label);
    expect(new Set(labels).size).toBe(labels.length);

    question.answers.forEach((answer) => {
      expect(answer._id).toMatch(OBJECT_ID);
      expect(typeof answer.label).toBe("string");
      expect(typeof answer.isGoodAnswer).toBe("boolean");
      expect(answer.explanation).toBe(`La bonne réponse était ${good[0].label}`);
    });

    intitulates.add(`${question.intitulate}|${good[0].label}`);
  });
  // 5 questions différentes
  expect(intitulates.size).toBe(5);
}

// Vérifie que le résultat, les questions et les réponses sont bien en base
async function expectSavedInDb(body) {
  const result = await Results.findById(body.resultId);
  expect(result).not.toBeNull();
  expect(result.user.toString()).toBe(userID);
  expect(result.total).toBe(5);
  expect(result.score).toBe(0);

  for (const question of body.quiz.questions) {
    const saved = await Questions.findById(question._id);
    expect(saved.result.toString()).toBe(body.resultId);

    const proposals = await Proposals.find({ question: question._id });
    expect(proposals).toHaveLength(question.answers.length);
    proposals.forEach((p) => expect(p.userChoice).toBe(false));
  }
}

describe("GET /quiz/planets/:token", () => {
  it("returns a quiz of 5 planet questions with the expected structure", async () => {
    const res = await request(app).get(`/quiz/planets/${token}`);

    expect(res.statusCode).toBe(200);
    expectQuizStructure(res.body, "Planets");
    res.body.quiz.questions.forEach((question) => {
      expect(question.image).toBeNull();
      // 4 réponses, sauf les questions oui/non qui en ont 2
      const labels = question.answers.map((a) => a.label);
      expect(labels.includes("Oui") ? 2 : 4).toBe(labels.length);
    });
    await expectSavedInDb(res.body);
  });

  it("returns result: false for an unknown token", async () => {
    const res = await request(app).get("/quiz/planets/unknown-token");

    expect(res.body.result).toBe(false);
    expect(res.body.message).toBe("User unknown");
    expect(res.body).not.toHaveProperty("quiz");
  });
});

describe("GET /quiz/constellations/:token", () => {
  it("returns a quiz of 5 constellation questions with the expected structure", async () => {
    const res = await request(app).get(`/quiz/constellations/${token}`);

    expect(res.statusCode).toBe(200);
    expectQuizStructure(res.body, "Constellation");
    res.body.quiz.questions.forEach((question) => {
      expect(question.intitulate).toBe("Quelle est cette constellation ?");
      expect(typeof question.image).toBe("string");
      expect(question.answers).toHaveLength(4);
    });
    await expectSavedInDb(res.body);
  });

  it("returns result: false for an unknown token", async () => {
    const res = await request(app).get("/quiz/constellations/unknown-token");

    expect(res.body.result).toBe(false);
    expect(res.body.message).toBe("User unknown");
    expect(res.body).not.toHaveProperty("quiz");
  });
});
