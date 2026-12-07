var express = require('express');
var router = express.Router();

/* GET nasa apod. */
router.get('/nasaAPOD', function(req, res, next) {
 res.json({ result: true, key:process.env.NASA_APOD_API_KEY });
});

module.exports = router;
