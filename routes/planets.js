var express = require('express');
var router = express.Router();
const Planets = require('../models/planets.json');

/* GET palnets listing. */
router.get('/', function(req, res, next) {
  res.json({ result: true, planets : Planets });
});



// GET /planets/mars : une seule planète
router.get('/:name', (req, res) => {
  // On cherche la planète dont le nom correspond, sans tenir compte des majuscules
  const planete = Planets.find(
    (p) => p.name.toLowerCase() === req.params.name.toLowerCase()
  );

  if (!planete) {
    return res.json({ result: false, error: 'Planète introuvable' });
  }
  res.json({ result: true, planete });
});
module.exports = router;
