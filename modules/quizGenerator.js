const Questions = require("../models/questions");
const Proposals = require("../models/proposals");


const planetsQuiz = require("../data/planetsQuiz.json");
const planets = require("../data/planets.json");
const moonQuiz = require("../data/moonQuiz.json");


//fonction pour supprimer l'historique si l'on arrive 


const NB_QUESTIONS = 5;
const NB_WRONG_ANSWERS = 3;
// Les valeurs doivent correspondre à celles de planetsQuiz.json ("de glace", pas "glace")
const typePlanets = ["rocheuse", "gazeuse", "de glace", "quantique"];
const planetNames = planets.map((p) => p.name);

// Tire `count` index différents dans [0, max[, en excluant ceux de `exclude`
function randomIndexes(count, max, exclude = []) {
  const picked = [];
  while (picked.length < count) {
    const n = Math.floor(Math.random() * max);
    if (!picked.includes(n) && !exclude.includes(n)) picked.push(n);
  }
  return picked;
}

// Mélange un tableau (Fisher-Yates) pour que la bonne réponse ne soit pas toujours en premier
function shuffle(array) {
  const a = [...array];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Pioche `count` éléments au hasard dans `pool`, sans doublon et sans `goodAnswer`
function pickWrong(pool, goodAnswer, count = NB_WRONG_ANSWERS) {
  const candidates = [...new Set(pool)].filter((label) => label !== goodAnswer);
  return shuffle(candidates).slice(0, count);
}

// Mauvaises réponses pour une question qui n'est ni un type ni un oui/non
function wrongAnswersFromCategory(answer, category) {
  // La réponse est un nom de planète : on propose d'autres planètes
  if (planetNames.includes(answer)) {
    return pickWrong(planetNames, answer);
  }

  // La réponse est une valeur du champ (ex : "97" satellites) : d'autres valeurs de ce champ
  const values = planets.map((p) => String(p[category]));
  if (values.includes(answer) && new Set(values).size > NB_WRONG_ANSWERS) {
    return pickWrong(values, answer);
  }

  // La réponse est un nombre calculé (ex : "4" planètes rocheuses) : des nombres proches
  if (/^\d+$/.test(answer)) {
    const n = Number(answer);
    const near = [n - 2, n - 1, n + 1, n + 2, n + 3]
      .filter((x) => x >= 0)
      .map(String);
    return pickWrong(near, answer);
  }

  // La réponse est une paire (ex : "Jupiter et Saturne") : d'autres paires de planètes
  const pairs = [];
  for (let i = 0; i < planetNames.length; i++) {
    for (let j = i + 1; j < planetNames.length; j++) {
      pairs.push(`${planetNames[i]} et ${planetNames[j]}`);
    }
  }
  return pickWrong(pairs, answer);
}

// Génération d'un panel de 5 questions parmi les données, enregistrées en base
async function planetsQuestionsGenerator(resultId) {
  // 5 questions différentes
  const questionIndexes = randomIndexes(NB_QUESTIONS, planetsQuiz.length);
  const questions = [];

  for (let i = 0; i < questionIndexes.length; i++) {
    const planetQuiz = planetsQuiz[questionIndexes[i]];
    const goodAnswer = planetQuiz.answer;

    // Question enregistrée en base, rattachée au résultat
    const savedQuestion = await new Questions({
      category: "Planets",
      subject: planetQuiz.category,
      intitulate: planetQuiz.question,
      result: resultId,
    }).save();

    // Les réponses sont différentes selon le type de sujet
    let wrongLabels;
    switch (goodAnswer) {
      // Type de planète : trois autres réponses dans typePlanets pour faire un total de 4
      case "rocheuse":
      case "gazeuse":
      case "de glace":
        wrongLabels = pickWrong(typePlanets, goodAnswer);
        break;
      // Réponse oui ou non : on ajoute l'inverse
      case "Oui":
      case "Non":
        wrongLabels = [goodAnswer === "Oui" ? "Non" : "Oui"];
        break;
      // Tous les autres cas : trois autres réponses dans la même catégorie de data/planets.json
      default:
        wrongLabels = wrongAnswersFromCategory(goodAnswer, planetQuiz.category);
        break;
    }

    const answers = shuffle([
      { label: goodAnswer, isGoodAnswer: true },
      ...wrongLabels.map((label) => ({ label, isGoodAnswer: false })),
    ]);

    // Réponses enregistrées dans proposals, toutes liées au _id de la question
    const savedProposals = await Proposals.insertMany(
      answers.map((answer) => ({
        label: answer.label,
        explanation: `La bonne réponse était ${goodAnswer}`,
        isGoodAnswer: answer.isGoodAnswer,
        userChoice: false,
        question: savedQuestion._id,
      })),
    );

    // Même structure que /constellations ; pas d'image pour les questions planètes
    questions.push({
      _id: savedQuestion._id,
      number: i + 1,
      category: savedQuestion.category,
      intitulate: savedQuestion.intitulate,
      image: null,
      answers: savedProposals.map((p) => ({
        _id: p._id,
        label: p.label,
        isGoodAnswer: p.isGoodAnswer,
        explanation: p.explanation,
      })),
    });
  }

  return questions;
}

// Génération de 5 questions aléatoires sur la Lune
async function moonQuestionsGenerator(resultId) {
  const questionIndexes = randomIndexes(NB_QUESTIONS, moonQuiz.length);

  const questions = [];

  for (let i = 0; i < questionIndexes.length; i++) {
    const moonQuestion = moonQuiz[questionIndexes[i]];
    const goodAnswer = moonQuestion.answer;

    // Enregistrement de la question dans MongoDB
    const savedQuestion = await new Questions({
      category: "Moon",
      subject: moonQuestion.category,
      intitulate: moonQuestion.question,
      result: resultId,
    }).save();

    // Récupération des réponses de la même catégorie
    const pool = moonQuiz
      .filter((q) => q.category === moonQuestion.category)
      .map((q) => q.answer);

    // Sélection de 3 mauvaises réponses
    const wrongLabels = pickWrong(pool, goodAnswer);

    // Mélange des 4 propositions
    const answers = shuffle([
      { label: goodAnswer, isGoodAnswer: true },
      ...wrongLabels.map((label) => ({
        label: label,
        isGoodAnswer: false,
      })),
    ]);

    // Enregistrement des propositions dans MongoDB
    const savedProposals = await Proposals.insertMany(
      answers.map((answer) => ({
        label: answer.label,
        explanation: `La bonne réponse était ${goodAnswer}`,
        isGoodAnswer: answer.isGoodAnswer,
        userChoice: false,
        question: savedQuestion._id,
      })),
    );

    // Préparation des données pour le frontend
    questions.push({
      _id: savedQuestion._id,
      number: i + 1,
      category: savedQuestion.category,
      intitulate: savedQuestion.intitulate,
      image: null,
      answers: savedProposals.map((p) => ({
        _id: p._id,
        label: p.label,
        isGoodAnswer: p.isGoodAnswer,
        explanation: p.explanation,
      })),
    });
  }

  return questions;
}

module.exports = {
  randomIndexes,
  shuffle,
  planetsQuestionsGenerator,
  moonQuestionsGenerator,
};
