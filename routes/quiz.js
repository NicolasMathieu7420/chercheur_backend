var express = require('express');
var router = express.Router();
const  Proposals  = require('../models/proposals');

/* GET results. */
router.get('/results/:userID', function(req, res, next) {
  if(!req.params.userID || req.params.userID === '') {
    res.json({ result: false, error: 'Missing or empty fields' });
    return;
  }
  Proposals.findOne({user:req.params.userID}).then(data => {
    if (data === null) {
        res.json({ result: false, message:'Utilisateur inconnu'})
        }
    else {
        res.json({ result: true, data });
        }
    })
  res.send('respond with a resource');
});

/* GET constellations. */
router.get('/constellations', function(req, res, next) {
  

  res.send('respond with a resource');
});

module.exports = router;
