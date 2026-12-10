var express = require('express');
var router = express.Router();
const Missions = require('../data/missions.json');

/* GET planets listing. */
router.get('/', function(req, res, next) {
  res.json({ result: true, missions : Missions });
});

module.exports = router;