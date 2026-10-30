const footballService = require('../services/football.service');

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

module.exports = {
  getLeagues,
  getStandings,
  getMatches,
  getTopScorers,
  getLiveMatches,
};
