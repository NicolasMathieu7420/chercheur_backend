const planets = require('../data/planetsQuiz.json');
const typePlanets = ["rocheuse", "gazeuse", "glace", "quantique"]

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

// Generation d'un panel de 5 questions parmis les données
function planetsQuestionsGenerator() {
    // 5 planètes différentes pour les 5 questions
    const questionIndexes = randomIndexes(NB_QUESTIONS, planets.length);
    const questions = [];

    for (let i = 0; i < questionIndexes.length; i++) {
          const planet = planets[questionIndexes[i]];
          // Les réponses sont différentes selon le type de sujet
          switch (planet.category) {
            // Type de planète, il y a seulement trois réponses, on ajoute un réponse 
            case 'type':
                const goodType = { label: planet.answer, isGoodAnswer: true }
                
            break;
          }
    }
}

export { randomIndexes, shuffle, planetsQuestionsGenerator }