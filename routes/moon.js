var express = require('express');
var router = express.Router();

// GET /moon/key : renvoie la clé API FreeAstroAPI (lue dans le .env)
router.get('/key', function (req, res) {
  const freeAstroApi = process.env.FREE_ASTRO_API_KEY;

  if (!freeAstroApi) {
    return res.json({ result: false, error: 'FREE_ASTRO_API_KEY manquante dans le .env' });
  }

  res.json({ result: true, key: freeAstroApi });
});

module.exports = router;
