const express = require('express');
const router = express.Router();
const matchController = require('../controllers/matchController');

// Match operations
router.post('/create', matchController.createMatch);
router.post('/join', matchController.joinMatch);
router.post('/commit', matchController.submitCommit);
router.post('/reveal', matchController.submitReveal);
router.get('/status/:matchId', matchController.getMatchStatus);
router.get('/open', matchController.getOpenMatches);

module.exports = router;
