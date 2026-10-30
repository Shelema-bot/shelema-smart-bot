const express = require('express');
const footballController = require('../controllers/football.controller');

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

module.exports = router;
