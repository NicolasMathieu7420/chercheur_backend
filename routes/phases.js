var express = require('express');
var router = express.Router();
// data/phases.json est de la forme { "phases": [ { id, nom, visibilite, ... } ] }
const Phases = require('../data/phases.json');


// GET toutes les phases : renvoie { result, phases: { phases: [...] } }
router.get('/', function(req, res, next) {
  res.json({ result: true, phases : Phases });
});


// GET /phases/new_moon : une seule phase
router.get('/:idPhase', (req, res) => {
  const phase = Phases.phases.find(
    (p) => p.id === req.params.idPhase
  );

  if (!phase) {
    return res.json({ result: false, error: 'Phase introuvable' });
  }
  res.json({ result: true, phase });
});

module.exports = router;
