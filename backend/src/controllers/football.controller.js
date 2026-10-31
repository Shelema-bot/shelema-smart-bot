const footballService = require('../services/footballService');
const footballAlertService = require('../services/footballAlert.service');

/**
 * Controller for Football Center endpoints
 */

/**
 * GET /api/football/leagues
 * Returns list of supported leagues
 */
const getLeagues = async (req, res) => {
  try {
    const leagues = footballService.getLeagues();
    return res.status(200).json({
      success: true,
      count: leagues.length,
      data: leagues,
    });
  } catch (error) {
    console.error('❌ [Football Controller] Error fetching leagues:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch football leagues.',
      error: error.message,
    });
  }
};

/**
 * GET /api/football/standings/:league
 * Returns league standings
 */
const getStandings = async (req, res) => {
  try {
    const leagueKey = req.params.league || req.query.league;
    if (!leagueKey) {
      return res.status(400).json({
        success: false,
        message: 'League parameter is required. Supported leagues: ethiopia, epl, ucl.',
      });
    }

    const result = await footballService.getStandings(leagueKey);
    return res.status(200).json({
      success: true,
      league: result.league,
      source: result.source,
      lastUpdated: result.lastUpdated,
      data: result.standings,
    });
  } catch (error) {
    console.error('❌ [Football Controller] Error fetching standings:', error.message);
    const statusCode = error.message.includes('Unsupported league') ? 400 : 500;
    return res.status(statusCode).json({
      success: false,
      message: error.message || 'Football data is currently updating. Please try again shortly.',
    });
  }
};

/**
 * GET /api/football/matches/:league
 * Returns recent scores and upcoming fixtures
 */
const getMatches = async (req, res) => {
  try {
    const leagueKey = req.params.league || req.query.league;
    if (!leagueKey) {
      return res.status(400).json({
        success: false,
        message: 'League parameter is required. Supported leagues: ethiopia, epl, ucl.',
      });
    }

    const result = await footballService.getMatches(leagueKey);
    return res.status(200).json({
      success: true,
      league: result.league,
      timezone: result.timezone || 'Africa/Addis_Ababa (EAT)',
      source: result.source,
      lastUpdated: result.lastUpdated,
      data: result.matches,
    });
  } catch (error) {
    console.error('❌ [Football Controller] Error fetching matches:', error.message);
    const statusCode = error.message.includes('Unsupported league') ? 400 : 500;
    return res.status(statusCode).json({
      success: false,
      message: error.message || 'Football data is currently updating. Please try again shortly.',
    });
  }
};

/**
 * GET /api/football/topscorers/:league
 * Returns top goalscorers
 */
const getTopScorers = async (req, res) => {
  try {
    const leagueKey = req.params.league || req.query.league;
    if (!leagueKey) {
      return res.status(400).json({
        success: false,
        message: 'League parameter is required. Supported leagues: ethiopia, epl, ucl.',
      });
    }

    const result = await footballService.getTopScorers(leagueKey);
    return res.status(200).json({
      success: true,
      league: result.league,
      source: result.source,
      lastUpdated: result.lastUpdated,
      data: result.topScorers,
    });
  } catch (error) {
    console.error('❌ [Football Controller] Error fetching top scorers:', error.message);
    const statusCode = error.message.includes('Unsupported league') ? 400 : 500;
    return res.status(statusCode).json({
      success: false,
      message: error.message || 'Football data is currently updating. Please try again shortly.',
    });
  }
};

/**
 * GET /api/football/live
 * GET /api/football/live/:league
 * Returns real-time live games with 60s cache
 */
const getLiveMatches = async (req, res) => {
  try {
    const leagueKey = req.params.league || req.query.league || 'all';
    const allowSimulation = req.query.simulate !== 'false';
    const bypassCache = req.query.refresh === 'true' || req.query.simulate === 'false';

    const result = await footballService.getLiveMatches(leagueKey, { allowSimulation, bypassCache });
    return res.status(200).json({
      success: true,
      league: result.league,
      hasLiveMatches: result.hasLiveMatches,
      count: result.count,
      timezone: result.timezone || 'Africa/Addis_Ababa (EAT)',
      source: result.source,
      lastUpdated: result.lastUpdated,
      data: result.matches,
    });
  } catch (error) {
    console.error('❌ [Football Controller] Error fetching live matches:', error.message);
    const statusCode = error.message.includes('Unsupported league') ? 400 : 500;
    return res.status(statusCode).json({
      success: false,
      message: error.message || 'Football data is currently updating. Please try again shortly.',
    });
  }
};

/**
 * GET /api/football/match/:id
 * Returns specific match details (lineups, events, stats)
 */
const getMatchDetails = async (req, res) => {
  try {
    const fixtureId = req.params.id;
    if (!fixtureId) {
      return res.status(400).json({
        success: false,
        message: 'Fixture ID is required.',
      });
    }

    const result = await footballService.getMatchDetails(fixtureId);
    return res.status(200).json({
      success: true,
      source: result.source,
      lastUpdated: result.lastUpdated,
      data: result.data,
    });
  } catch (error) {
    console.error('❌ [Football Controller] Error fetching match details:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message || 'Football match details currently unavailable.',
    });
  }
};

/**
 * GET /api/football/poller/status
 * Diagnostic status of the background polling worker
 */
const getPollerStatus = async (req, res) => {
  try {
    const status = footballAlertService.getStatus();
    return res.status(200).json({
      success: true,
      data: status,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve football poller status',
      error: error.message,
    });
  }
};

/**
 * POST /api/football/poller/trigger
 * Manually trigger a poll cycle (e.g. for testing or forced check)
 */
const triggerPoll = async (req, res) => {
  try {
    const simulate = req.query.simulate === 'true' || req.body?.simulate === true;
    const forceDispatch = req.query.force === 'true' || req.body?.force === true;

    const result = await footballAlertService.pollActiveMatches({ simulate, forceDispatch });
    return res.status(200).json({
      success: true,
      message: 'Football poller cycle completed',
      data: result,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to execute football poller cycle',
      error: error.message,
    });
  }
};

module.exports = {
  getLeagues,
  getStandings,
  getMatches,
  getTopScorers,
  getLiveMatches,
  getMatchDetails,
  getPollerStatus,
  triggerPoll,
};
