var express = require('express');
var router = express.Router();
// models/planetes.json est un tableau.
const Planets = require('../data/planets.json');

/* GET toutes les planètes. */
router.get('/', function(req, res, next) {
  res.json({ result: true, planets : Planets });
});

module.exports = router;
