var express = require('express');
var router = express.Router();
// models/missions.json est un tableau : 
const Missions = require('../data/missions.json');

/* GET missions listing. */
router.get('/', function(req, res, next) {
  res.json({ result: true, missions : Missions });
});

module.exports = router;