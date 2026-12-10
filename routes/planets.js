var express = require('express');
var router = express.Router();
const Planets = require('../data/planets.json');

/* GET planets listing. */
router.get('/', function(req, res, next) {
  res.json({ result: true, planets : Planets });
});

module.exports = router;
