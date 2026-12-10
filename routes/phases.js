var express = require('express');
var router = express.Router();
// models/phases.json est un tableau : [ { idPhase, name, visibility, ... } ]
const Phases = require('../models/phases.json');


// GET toutes les phases : renvoie { result, phases: [...] }
router.get('/', function(req, res, next) {
  res.json({ result: true, phases : Phases });
});


// GET /phases/nouvelle_lune : une seule phase
router.get('/:idPhase', (req, res) => {
  const phase = Phases.find(
    (p) => p.idPhase === req.params.idPhase
  );

  if (!phase) {
    return res.json({ result: false, error: 'Phase introuvable' });
  }
  res.json({ result: true, phase });
});

module.exports = router;
