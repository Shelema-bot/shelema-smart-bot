const express = require('express');
const footballController = require('../controllers/football.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

/**
 * @route   GET /api/football/leagues
 * @desc    Get all supported leagues
 * @access  Public
 */
router.get('/leagues', footballController.getLeagues);

/**
 * @route   GET /api/football/standings/:league
 * @desc    Get league standings / table
 * @access  Public
 */
router.get('/standings/:league', footballController.getStandings);

/**
 * @route   GET /api/football/matches/:league
 * @desc    Get recent scores & upcoming fixtures (Africa/Addis_Ababa timezone)
 * @access  Public
 */
router.get('/matches/:league', footballController.getMatches);

/**
 * @route   GET /api/football/topscorers/:league
 * @desc    Get league top goalscorers
 * @access  Public
 */
router.get('/topscorers/:league', footballController.getTopScorers);

/**
 * @route   GET /api/football/live
 * @desc    Get all current live matches across leagues (60s TTL cache)
 * @access  Public
 */
router.get('/live', footballController.getLiveMatches);

/**
 * @route   GET /api/football/live/:league
 * @desc    Get live matches for a specific league
 * @access  Public
 */
router.get('/live/:league', footballController.getLiveMatches);

/**
 * @route   GET /api/football/match/:id
 * @desc    Get detailed stats, lineups & events for a match
 * @access  Public
 */
router.get('/match/:id', footballController.getMatchDetails);

/**
 * @route   GET /api/football/poller/status
 * @desc    Get background alert poller diagnostic status
 * @access  Public
 */
router.get('/poller/status', footballController.getPollerStatus);

/**
 * @route   POST /api/football/poller/trigger
 * @desc    Manually trigger an automated background polling cycle
 * @access  Admin
 */
router.post('/poller/trigger', protect, authorize('admin'), footballController.triggerPoll);

module.exports = router;
