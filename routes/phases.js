var express = require('express');
var router = express.Router();
const Phases = require('../models/phases.json');


// GET toutes les phases
router.get('/', function(req, res, next) {
  res.json({ result: true, phases : Phases });
});


// GET /phases/nouvelle lune : une seule phase
router.get('/:idPhase', (req, res) => {
  // On cherche la phase dont le nom correspond, sans tenir compte des majuscules
  const phase = Phases.find(
    (p) => p.idPhase === req.params.idPhase
  );

  if (!phase) {
    return res.json({ result: false, error: 'Phase introuvable' });
  }
  res.json({ result: true, phase });
});

module.exports = router;