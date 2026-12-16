/**
 * @jest-environment node
 */
require("dotenv").config();
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("./app");
const Users = require("./models/users");
const Results = require("./models/results");
const Questions = require("./models/questions");
const Proposals = require("./models/proposals");
const connectDB = require("./models/connection");
jest.setTimeout(30000);
// Ces routes lisent et écrivent en base : on garde la vraie connexion MongoDB
// ligne 16 à 60 préparation pour effectuer le test.
// Deux faux utilisateurs : un qui joue des quiz, un qui n'en a jamais fait
const TOKEN = `test-results-${Date.now()}`;
const TOKEN_NO_QUIZ = `test-results-empty-${Date.now()}`;
let user;
let userNoQuiz;

// Deux quiz créés au début, réutilisés par tous les tests
let quiz1; // { resultId, quiz: { questions } }
let quiz2;

// Crée un quiz sur les planètes pour l'utilisateur de test
async function createQuiz() {
  const res = await request(app).get(`/quiz/planets/${TOKEN}`);
  expect(res.body.result).toBe(true);
  return res.body;
}

// Pour chaque question, l'_id de la bonne réponse et celui d'une mauvaise
function goodAnswerId(question) {
  return question.answers.find((a) => a.isGoodAnswer)._id;
}
function wrongAnswerId(question) {
  return question.answers.find((a) => !a.isGoodAnswer)._id;
}

beforeAll(async () => {
  await connectDB();
  user = await new Users({ username: "test-results", token: TOKEN }).save();
  userNoQuiz = await new Users({ username: "test-results-empty", token: TOKEN_NO_QUIZ }).save();

  quiz1 = await createQuiz();
  quiz2 = await createQuiz();
});

afterAll(async () => {
  // Supprime tout ce que les tests ont créé en base
  const results = await Results.find({ user: user._id });
  const resultIds = results.map((r) => r._id);
  const questions = await Questions.find({ result: { $in: resultIds } });
  await Proposals.deleteMany({ question: { $in: questions.map((q) => q._id) } });
  await Questions.deleteMany({ result: { $in: resultIds } });
  await Results.deleteMany({ user: user._id });
  await Users.deleteMany({ _id: { $in: [user._id, userNoQuiz._id] } });

  // app.js ouvre une connexion MongoDB à l'import : on la ferme pour que Jest se termine
  await mongoose.connection.close();
});

describe("PUT /results/:resultId", () => {
  it("returns result: false for an invalid resultId", async () => {
    const res = await request(app).put("/results/not-an-id").send({ answers: [] });

    expect(res.body.result).toBe(false);
    expect(res.body.error).toBe("Missing or invalid data");
  });

  it("returns result: false when answers is not an array", async () => {
    const res = await request(app)
      .put(`/results/${quiz1.resultId}`)
      .send({ answers: "pas un tableau" });

    expect(res.body.result).toBe(false);
    expect(res.body.error).toBe("Missing or invalid data");
  });

  it("returns result: false for an unknown resultId", async () => {
    const unknownId = new mongoose.Types.ObjectId().toString();
    const res = await request(app).put(`/results/${unknownId}`).send({ answers: [] });

    expect(res.body.result).toBe(false);
    expect(res.body.error).toBe("Résultat introuvable");
  });

  it("saves the answers and computes the score (2 good, 3 wrong → 2)", async () => {
    const questions = quiz1.quiz.questions;
    // 2 bonnes réponses puis 3 mauvaises
    const answers = questions.map((q, i) => (i < 2 ? goodAnswerId(q) : wrongAnswerId(q)));

    const res = await request(app).put(`/results/${quiz1.resultId}`).send({ answers });

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ result: true, score: 2, total: 5 });

    // Le score est bien enregistré en base
    const saved = await Results.findById(quiz1.resultId);
    expect(saved.score).toBe(2);

    // Seules les propositions envoyées sont marquées comme choisies
    const chosen = await Proposals.find({
      question: { $in: questions.map((q) => q._id) },
      userChoice: true,
    });
    expect(chosen.map((p) => p._id.toString()).sort()).toEqual([...answers].sort());
  });

  it("ignores proposals that belong to another quiz", async () => {
    // On envoie au quiz 2 les bonnes réponses... du quiz 1
    const answersFromQuiz1 = quiz1.quiz.questions.map(goodAnswerId);

    const res = await request(app)
      .put(`/results/${quiz2.resultId}`)
      .send({ answers: answersFromQuiz1 });

    expect(res.body.result).toBe(true);
    expect(res.body.score).toBe(0);
  });
});

describe("GET /results/detail/:resultId", () => {
  it("returns result: false for an invalid resultId", async () => {
    const res = await request(app).get("/results/detail/not-an-id");

    expect(res.body.result).toBe(false);
    expect(res.body.error).toBe("Missing or invalid resultId");
  });

  it("returns result: false for an unknown resultId", async () => {
    const unknownId = new mongoose.Types.ObjectId().toString();
    const res = await request(app).get(`/results/detail/${unknownId}`);

    expect(res.body.result).toBe(false);
    expect(res.body.error).toBe("Résultat introuvable");
  });

  it("returns the score, the category and, for each question, the good and the chosen answer", async () => {
    // quiz1 a reçu ses réponses dans les tests PUT : 2 bonnes puis 3 mauvaises
    const res = await request(app).get(`/results/detail/${quiz1.resultId}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.result).toBe(true);
    expect(res.body.score).toBe(2);
    expect(res.body.total).toBe(5);
    expect(res.body.category).toBe("Planets");
    expect(res.body.questions).toHaveLength(5);

    res.body.questions.forEach((question) => {
      const original = quiz1.quiz.questions.find((q) => q._id === question._id);
      const index = quiz1.quiz.questions.indexOf(original);

      expect(question.category).toBe("Planets");
      expect(question.intitulate).toBe(original.intitulate);
      expect(question.goodAnswer._id).toBe(goodAnswerId(original));
      expect(question.goodAnswer.isGoodAnswer).toBe(true);
      // les 2 premières questions ont été réussies, les 3 autres ratées
      const expectedChoice = index < 2 ? goodAnswerId(original) : wrongAnswerId(original);
      expect(question.userAnswer._id).toBe(expectedChoice);
    });
  });
});

describe("GET /results/:token", () => {
  it("returns result: false for an unknown token", async () => {
    const res = await request(app).get("/results/token-qui-n-existe-pas");

    expect(res.body.result).toBe(false);
    expect(res.body.error).toBe("Utilisateur non connecté");
  });

  it("returns result: false for a user without any quiz", async () => {
    const res = await request(app).get(`/results/${TOKEN_NO_QUIZ}`);

    expect(res.body.result).toBe(false);
    expect(res.body.message).toBe("Aucun quiz pour cet utilisateur");
  });

  it("returns the history of the user, most recent first, with the category", async () => {
    const res = await request(app).get(`/results/${TOKEN}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.result).toBe(true);
    expect(res.body.results).toHaveLength(2);

    // les deux quiz créés au début sont bien là
    const ids = res.body.results.map((r) => r._id);
    expect(ids).toEqual(expect.arrayContaining([quiz1.resultId, quiz2.resultId]));

    // triés du plus récent au plus ancien
    const dates = res.body.results.map((r) => new Date(r.date).getTime());
    expect(dates[0]).toBeGreaterThanOrEqual(dates[1]);

    res.body.results.forEach((r) => {
      expect(r.category).toBe("Planets");
      expect(r.total).toBe(5);
      expect(typeof r.score).toBe("number");
    });
  });
});
