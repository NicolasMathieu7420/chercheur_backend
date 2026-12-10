var express = require('express');
var router = express.Router();

/* GET nasa apod. */
router.get('/nasaAPOD', function(req, res, next) {
 res.json({ result: true, key:process.env.NASA_APOD_API_KEY });
});

/* GET moon api key : renvoie la clé API FreeAstroAPI (lue dans le .env) */
router.get('/moon', function (req, res) {
  const freeAstroApi = process.env.FREE_ASTRO_API_KEY;

  if (!freeAstroApi) {
    return res.json({ result: false, error: 'FREE_ASTRO_API_KEY manquante dans le .env' });
  }

  res.json({ result: true, key: freeAstroApi });
});

module.exports = router;
