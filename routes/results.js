var express = require("express");
var router = express.Router();
const mongoose = require("mongoose");
const Results = require("../models/results");
const Questions = require("../models/questions");
const Proposals = require("../models/proposals");
const Users = require("../models/users")



// enregister le résultat de l'utilisateur
router.put("/:resultId", async function (req, res) {
  const { resultId } = req.params;
  // le front enverra : { answers: ["id_proposition_1", "id_proposition_2", ...] }
  const { answers } = req.body;

  if (!mongoose.isValidObjectId(resultId) || !Array.isArray(answers)) {
    res.json({ result: false, error: "Missing or invalid data" });
    return;
  }

  try {
    // ① le résultat existe-t-il ?
    const result = await Results.findById(resultId);
    if (result === null) {
      res.json({ result: false, error: "Résultat introuvable" });
      return;
    }

    // ② les ids des questions de ce quiz
    const questions = await Questions.find({ result: result._id });
    const questionIds = questions.map((q) => q._id);

    // ③ marquer les propositions choisies
    await Proposals.updateMany(
      { _id: { $in: answers }, question: { $in: questionIds } },   // lesquelles
      { userChoice: true }                                      // ce qu'on change
    );

    // ④ compter les propositions de CE quiz qui sont à la fois choisies ET bonnes
    const score = await Proposals.countDocuments({
      question: { $in: questionIds },
      userChoice: true,
      isGoodAnswer: true,
    });

    // ⑤ enregistrer le score
    result.score = score;
    result.finished = true;
    await result.save();

    res.json({ result: true, score, total: result.total });
  } catch (error) {
    res.status(500).json({ result: false, error: error.message });
  }
});

/* GET afficher le resultat d'un quiz. */
router.get("/detail/:resultId", async function (req, res) {
  const { resultId } = req.params;
  if (!mongoose.isValidObjectId(resultId)) {
    res.json({ result: false, error: "Missing or invalid resultId" });
    return;
  }


  try {
    const result = await Results.findById(resultId);
    if (result === null) {
      res.json({ result: false, error: "Résultat introuvable" });
      return;
    }

    // les questions de ce résultat

    const questions = await Questions.find({result: resultId});

    // la bonne réponse 

    const questionIds = questions.map((q)=> q._id);
    // récuperer les bonnes réponses et les mauvaises réponses de l'utilisateur
    const proposals = await Proposals.find({
  question: { $in: questionIds },
  $or: [ { isGoodAnswer: true }, { userChoice: true } ],
});

  //pour chaque question, on range sa bonne réponse

const detail = questions.map((question) => {
  // les propositions de CETTE question
  const own = proposals.filter((p) => p.question.toString() === question._id.toString());
   
  return {
    _id: question._id,
    category: question.category,
    intitulate: question.intitulate,
    goodAnswer: own.find((p) => p.isGoodAnswer === true),
    userAnswer: own.find((p) => p.userChoice === true),
  };
});

    res.json({ result: true, score: result.score, total: result.total, questions: detail, category: detail[0]?.category});

  } catch (error) {
    res.status(500).json({ result: false, error: error.message });
  }
});

/* GET tout les résultats pour l'hitorique .*/
router.get("/:token", async function (req, res) {
  const { token } = req.params;

  try {
    // ① qui est l'utilisateur ?
    const user = await Users.findOne({ token: token });
    if (!user) {
      res.json({ result: false, error: "Utilisateur non connecté" });
      return;
    }

    // ② tous ses résultats, le plus récent d'abord
    const results = await Results.find({ user: user._id }).sort({ date: -1 });
    if (results.length === 0) {
      res.json({ result: false, message: "Aucun quiz pour cet utilisateur" });
      return;
    }

    // ③ les questions de TOUS ces résultats, en une seule recherche
    const resultIds = results.map((r) => r._id);
    const questions = await Questions.find({ result: { $in: resultIds } });

    // ④ pour chaque résultat, on prend la catégorie d'une de SES questions
    const history = results.map((r) => {
      const question = questions.find((q) => q.result.toString() === r._id.toString());
      return {
        _id: r._id,
        date: r.date,
        score: r.score,
        total: r.total,
        category: question?.category,
      };
    });

    res.json({ result: true, results: history });
  } catch (error) {
    res.status(500).json({ result: false, error: error.message });
  }
});
  



module.exports = router;