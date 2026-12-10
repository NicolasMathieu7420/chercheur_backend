var express = require("express");
var router = express.Router();
const mongoose = require("mongoose");
const Users = require("../models/users");
const Results = require("../models/results");
const Questions = require("../models/questions");
const Proposals = require("../models/proposals");


const constellations = require("../data/Constellations.json");

const {
  randomIndexes,
  shuffle,
  planetsQuestionsGenerator,
  moonQuestionsGenerator,
} = require("../modules/quizGenerator");

const NB_QUESTIONS = 5;
const NB_WRONG_ANSWERS = 3;
const QUESTION_INTITULATE = "Quelle est cette constellation ?";

<<<<<<< HEAD
/* GET results. */
router.get("/results/:token", async function (req, res) {
  const { token } = req.params;
  
  try {
    // Recherche utilisateur
    const userData = await Users.findOne({ token });
    if (userData === null) {
      res.json({ result: false, message: "User unknown" });
      return
    } 

    // Recherche des résultats
    const data = await Results.findOne({ user: userID });
    if (data === null) {
      res.json({ result: false, message: "User unknown" });
    } else {
      res.json({ result: true, data });
    }
  } catch (error) {
    res.status(500).json({ result: false, error: error.message });
  }
});

=======
>>>>>>> origin
/* GET constellations : génère un quiz de 5 questions sur les constellations */
router.get("/constellations/:token", async function (req, res) {
  const { token } = req.params;

  try {
    // Recherche utilisateur
    const data = await Users.findOne({ token });
    if (data === null) {
      res.json({ result: false, message: "User unknown" });
      return
    } 

    // Création nouveau résultat, rattaché à l'utilisateur
    const newResult = new Results({
      date: new Date(),
      score: 0,
      total: NB_QUESTIONS,
      user: data._id,
    });
    const savedResult = await newResult.save();

    // 5 constellations différentes pour les 5 questions
    const questionIndexes = randomIndexes(NB_QUESTIONS, constellations.length);
    const questions = [];

    for (let i = 0; i < questionIndexes.length; i++) {
      const constellation = constellations[questionIndexes[i]];
      const goodName = constellation.frenchName;

      // Question enregistrée en base, rattachée au résultat
      const savedQuestion = await new Questions({
        category: "Constellation",
        subject: goodName,
        intitulate: QUESTION_INTITULATE,
        result: savedResult._id,
      }).save();

      // 1 bonne réponse + 3 mauvaises (différentes, jamais égales à la bonne), mélangées
      const wrongNames = randomIndexes(
        NB_WRONG_ANSWERS,
        constellations.length,
        [questionIndexes[i]],
      ).map((wrongIndex) => constellations[wrongIndex].frenchName);
      const answers = shuffle([
        { label: goodName, isGoodAnswer: true },
        ...wrongNames.map((label) => ({ label, isGoodAnswer: false })),
      ]);

      // Réponses enregistrées dans proposals, toutes liées au _id de la question
      const savedProposals = await Proposals.insertMany(
        answers.map((answer) => ({
          label: answer.label,
          explanation: `La bonne réponse était ${goodName}`,
          isGoodAnswer: answer.isGoodAnswer,
          userChoice: false,
          question: savedQuestion._id,
        })),
      );

      // Le subject (= la bonne réponse) n'est pas renvoyé au front
      questions.push({
        _id: savedQuestion._id,
        number: i + 1,
        category: savedQuestion.category,
        intitulate: savedQuestion.intitulate,
        image: constellation.image,
        answers: savedProposals.map((p) => ({
          _id: p._id,
          label: p.label,
          isGoodAnswer: p.isGoodAnswer,
          explanation: p.explanation,
        })),
      });
    }

    res.json({ result: true, resultId: savedResult._id, quiz: { questions } });
  } catch (error) {
    res.status(500).json({ result: false, error: error.message });
  }
});

/* GET planets : génère un quiz de 5 questions sur les planètes */
router.get("/planets/:token", async function (req, res) {
  const { token } = req.params;
  
  try {
    // Recherche utilisateur
    const data = await Users.findOne({ token });
    if (data === null) {
      res.json({ result: false, message: "User unknown" });
      return
    } 

    // Création nouveau résultat, rattaché à l'utilisateur
    const newResult = new Results({
      date: new Date(),
      score: 0,
      total: NB_QUESTIONS,
      user: data._id,
    });
    const savedResult = await newResult.save();

    const questions = await planetsQuestionsGenerator(savedResult._id);

    res.json({ result: true, resultId: savedResult._id, quiz: { questions } });
  } catch (error) {
    res.status(500).json({ result: false, error: error.message });
  }
});
/* GET moon : génère un quiz de 5 questions sur la Lune */
router.get("/moon/:token", async function (req, res) {
  const { token } = req.params;

  try {
    // Recherche utilisateur
    const data = await Users.findOne({ token });
    if (data === null) {
      res.json({ result: false, message: "User unknown" });
      return
    } else {
      res.json({ result: true, data });
    }

    // Création du résultat rattaché à l'utilisateur
    const newResult = new Results({
      date: new Date(),
      score: 0,
      total: NB_QUESTIONS,
      user: data._id,
    });

    const savedResult = await newResult.save();

    // Génération des questions sur la Lune
    const questions = await moonQuestionsGenerator(savedResult._id);

    // Envoi des questions au frontend
    res.json({
      result: true,
      resultId: savedResult._id,
      quiz: { questions },
    });
  } catch (error) {
    res.status(500).json({
      result: false,
      error: error.message,
    });
  }
});

module.exports = router;
