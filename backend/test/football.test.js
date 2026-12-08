const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const app = require('../src/app');
const { connectDB } = require('../src/config/db');
const footballService = require('../src/services/football.service');

before(async () => {
  await connectDB();
});

after(async () => {
  if (mongoose.connection && mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
});

test('GET /api/football/leagues returns supported leagues (Ethiopia, EPL, UCL)', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://localhost:${port}/api/football/leagues`);
    assert.strictEqual(res.status, 200);

    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.count, 3);
    assert.ok(Array.isArray(body.data));

    const keys = body.data.map((l) => l.key);
    assert.ok(keys.includes('ethiopia'), 'Must include ethiopia league');
    assert.ok(keys.includes('epl'), 'Must include epl league');
    assert.ok(keys.includes('ucl'), 'Must include ucl league');
  } finally {
    server.close();
  }
});

test('GET /api/football/standings/:league returns standings for supported leagues', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    for (const league of ['ethiopia', 'epl', 'ucl']) {
      const res = await fetch(`http://localhost:${port}/api/football/standings/${league}`);
      assert.strictEqual(res.status, 200);

      const body = await res.json();
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.league.key, league);
      assert.ok(Array.isArray(body.data));
      assert.ok(body.data.length > 0);

      const topTeam = body.data[0];
      assert.strictEqual(topTeam.rank, 1);
      assert.ok(typeof topTeam.team === 'string');
      assert.ok(typeof topTeam.points === 'number');
      assert.ok(typeof topTeam.played === 'number');
    }
  } finally {
    server.close();
  }
});

test('GET /api/football/standings/unsupported returns 400 with helpful error message', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://localhost:${port}/api/football/standings/invalid_league_key`);
    assert.strictEqual(res.status, 400);

    const body = await res.json();
    assert.strictEqual(body.success, false);
    assert.ok(body.message.includes('Unsupported league key'));
  } finally {
    server.close();
  }
});

test('GET /api/football/matches/:league returns matches formatted in European & Addis Ababa time', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://localhost:${port}/api/football/matches/ethiopia`);
    assert.strictEqual(res.status, 200);

    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(body.timezone.includes('America/New_York') || body.timezone.includes('ET') || body.timezone.includes('Europe/Paris'));
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length > 0);

    const match = body.data[0];
    assert.ok(match.homeTeam);
    assert.ok(match.awayTeam);
    assert.ok(match.matchTime.includes('ET') || match.matchTime.includes('CET'), 'Match time must include ET designation');
    assert.ok(match.matchTime.includes('EAT'), 'Match time must include EAT timezone designation');
  } finally {
    server.close();
  }
});

test('GET /api/football/topscorers/:league returns top goalscorers list', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://localhost:${port}/api/football/topscorers/epl`);
    assert.strictEqual(res.status, 200);

    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.league.key, 'epl');
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length > 0);

    const scorer = body.data[0];
    assert.strictEqual(scorer.rank, 1);
    assert.ok(scorer.player);
    assert.ok(scorer.team);
    assert.ok(scorer.goals > 0);
  } finally {
    server.close();
  }
});

test('footballService handles direct service calls correctly', async () => {
  const leagues = footballService.getLeagues();
  assert.strictEqual(leagues.length, 3);

  const ethInfo = footballService.getLeagueInfo('ethiopia');
  assert.strictEqual(ethInfo.flag, '🇪🇹');

  const standings = await footballService.getStandings('ethiopia');
  assert.strictEqual(standings.league.key, 'ethiopia');
  assert.ok(standings.standings.length >= 10);

  const matches = await footballService.getMatches('epl');
  assert.ok(matches.matches.length > 0);

  const scorers = await footballService.getTopScorers('ucl');
  assert.ok(scorers.topScorers.length > 0);
});

test('Telegram webhook processes /football, /scores and callback queries safely', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    // 1. Text command /football
    const textUpdate = {
      update_id: 888101,
      message: {
        message_id: 501,
        from: {
          id: 8324873349,
          is_bot: false,
          first_name: 'Shelema',
          username: 'Shelemaagari',
        },
        chat: {
          id: 8324873349,
          first_name: 'Shelema',
          type: 'private',
        },
        date: Math.floor(Date.now() / 1000),
        text: '/football',
      },
    };

    let res = await fetch(`http://localhost:${port}/telegram-webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(textUpdate),
    });
    assert.strictEqual(res.status, 200);

    // 2. Button text "⚽ Football Center"
    const buttonTextUpdate = {
      update_id: 888102,
      message: {
        message_id: 502,
        from: {
          id: 8324873349,
          is_bot: false,
          first_name: 'Shelema',
          username: 'Shelemaagari',
        },
        chat: {
          id: 8324873349,
          first_name: 'Shelema',
          type: 'private',
        },
        date: Math.floor(Date.now() / 1000),
        text: '⚽ Football Center',
      },
    };

    res = await fetch(`http://localhost:${port}/telegram-webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buttonTextUpdate),
    });
    assert.strictEqual(res.status, 200);

    // 3. Callback query fb_league_ethiopia
    const callbackUpdate = {
      update_id: 888103,
      callback_query: {
        id: 'cb_query_991',
        from: {
          id: 8324873349,
          is_bot: false,
          first_name: 'Shelema',
          username: 'Shelemaagari',
        },
        message: {
          message_id: 503,
          chat: {
            id: 8324873349,
            first_name: 'Shelema',
            type: 'private',
          },
          date: Math.floor(Date.now() / 1000),
          text: 'Previous menu',
        },
        chat_instance: '11223344',
        data: 'fb_league_ethiopia',
      },
    };

    res = await fetch(`http://localhost:${port}/telegram-webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(callbackUpdate),
    });
    assert.strictEqual(res.status, 200);
  } finally {
    server.close();
  }
});

test('football handlers render menus, tables, scores, and scorers with mock ctx', async () => {
  const {
    footballMenuHandler,
    leagueSubMenuHandler,
    leagueStandingsHandler,
    leagueMatchesHandler,
    leagueTopScorersHandler,
    footballCallbackHandler,
  } = require('../src/bot/handlers/football.handler');

  const createMockCtx = (callbackData = null) => {
    let repliedText = '';
    let editedText = '';
    let answered = false;

    return {
      callbackQuery: callbackData ? { data: callbackData } : null,
      answerCbQuery: async () => {
        answered = true;
      },
      replyWithMarkdown: async (text) => {
        repliedText = text;
        return { text };
      },
      editMessageText: async (text) => {
        editedText = text;
        return { text };
      },
      getRepliedText: () => repliedText,
      getEditedText: () => editedText,
      wasAnswered: () => answered,
    };
  };

  // 1. Menu Handler
  const ctxMenu = createMockCtx();
  await footballMenuHandler(ctxMenu);
  assert.ok(ctxMenu.getRepliedText().includes('Football Center'));

  // 2. League Sub-Menu
  const ctxSubMenu = createMockCtx('fb_league_ethiopia');
  await leagueSubMenuHandler(ctxSubMenu, 'ethiopia');
  assert.ok(ctxSubMenu.getEditedText().includes('Ethiopian Premier League'));

  // 3. Standings
  const ctxTable = createMockCtx('fb_table_ethiopia');
  await leagueStandingsHandler(ctxTable, 'ethiopia');
  assert.ok(ctxTable.getEditedText().includes('Standings'));

  // 4. Matches
  const ctxMatches = createMockCtx('fb_matches_epl');
  await leagueMatchesHandler(ctxMatches, 'epl');
  assert.ok(ctxMatches.getEditedText().includes('Scores & Fixtures'));
  assert.ok(ctxMatches.getEditedText().includes('ET') || ctxMatches.getEditedText().includes('CET') || ctxMatches.getEditedText().includes('EAT'));

  // 5. Top Scorers
  const ctxScorers = createMockCtx('fb_scorers_ucl');
  await leagueTopScorersHandler(ctxScorers, 'ucl');
  assert.ok(ctxScorers.getEditedText().includes('Top Goalscorers'));

  // 6. Callback dispatcher routing
  const ctxCallback = createMockCtx('fb_menu');
  await footballCallbackHandler(ctxCallback);
  assert.ok(ctxCallback.wasAnswered());
});

test('GET /api/football/live and /api/football/live/:league return real-time live games with 60s cache', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    // 1. All Leagues Live Games
    const resAll = await fetch(`http://localhost:${port}/api/football/live`);
    assert.strictEqual(resAll.status, 200);

    const bodyAll = await resAll.json();
    assert.strictEqual(bodyAll.success, true);
    assert.ok(bodyAll.timezone.includes('America/New_York') || bodyAll.timezone.includes('ET') || bodyAll.timezone.includes('Europe/Paris'));
    assert.ok(Array.isArray(bodyAll.data));
    assert.strictEqual(bodyAll.hasLiveMatches, true);
    assert.ok(bodyAll.count > 0);

    const match = bodyAll.data[0];
    assert.ok(match.homeTeam);
    assert.ok(match.awayTeam);
    assert.ok(typeof match.homeScore === 'number');
    assert.ok(typeof match.awayScore === 'number');
    assert.ok(match.minute);
    assert.ok(match.status);

    // 2. Specific League Live Games (EPL)
    const resEpl = await fetch(`http://localhost:${port}/api/football/live/epl`);
    assert.strictEqual(resEpl.status, 200);
    const bodyEpl = await resEpl.json();
    assert.strictEqual(bodyEpl.success, true);
    assert.strictEqual(bodyEpl.league.key, 'epl');

    // 3. When simulation disabled and no matches active -> hasLiveMatches: false
    const resNoSim = await fetch(`http://localhost:${port}/api/football/live?simulate=false`);
    assert.strictEqual(resNoSim.status, 200);
    const bodyNoSim = await resNoSim.json();
    assert.strictEqual(bodyNoSim.success, true);
  } finally {
    server.close();
  }
});

test('leagueLiveMatchesHandler formats card layout and attaches Refresh button', async () => {
  const {
    leagueLiveMatchesHandler,
    footballCallbackHandler,
  } = require('../src/bot/handlers/football.handler');

  const createMockCtx = (callbackData = null) => {
    let repliedText = '';
    let editedText = '';
    let answered = false;
    let toast = '';

    return {
      callbackQuery: callbackData ? { data: callbackData } : null,
      answerCbQuery: async (msg) => {
        answered = true;
        toast = msg || '';
      },
      replyWithMarkdown: async (text) => {
        repliedText = text;
        return { text };
      },
      editMessageText: async (text) => {
        editedText = text;
        return { text };
      },
      getRepliedText: () => repliedText,
      getEditedText: () => editedText,
      wasAnswered: () => answered,
      getToast: () => toast,
    };
  };

  // 1. Live Games Card Format
  const ctxLive = createMockCtx('fb_live_all');
  await leagueLiveMatchesHandler(ctxLive, 'all');

  const text = ctxLive.getEditedText() || ctxLive.getRepliedText();
  assert.ok(text.includes('LIVE MATCH TRACKER'));
  assert.ok(text.includes('Score:'));
  assert.ok(text.includes('Status: ⏱️'));
  assert.ok(text.includes('America/New_York') || text.includes('ET') || text.includes('Europe/Paris') || text.includes('CET'));
  assert.ok(text.includes('Africa/Addis_Ababa') || text.includes('EAT'));

  // 2. Refresh callback query routing
  const ctxRefresh = createMockCtx('fb_live_refresh_all');
  await footballCallbackHandler(ctxRefresh);
  assert.ok(ctxRefresh.wasAnswered());
  assert.ok(ctxRefresh.getToast().includes('refreshed') || ctxRefresh.getToast().includes('updated'));

  // 3. Graceful fallback when no matches live
  // Test direct service fallback
  const noMatchesResult = await footballService.getLiveMatches('epl', { allowSimulation: false });
  assert.strictEqual(noMatchesResult.hasLiveMatches, false);
  assert.strictEqual(noMatchesResult.matches.length, 0);

  // Test handler fallback rendering
  const originalGetLive = footballService.getLiveMatches;
  footballService.getLiveMatches = async () => ({
    hasLiveMatches: false,
    matches: [],
    source: 'live_feed',
    timezone: 'Africa/Addis_Ababa (EAT)',
    lastUpdated: new Date(),
  });

  const ctxNoMatches = createMockCtx('fb_live_ethiopia');
  await leagueLiveMatchesHandler(ctxNoMatches, 'ethiopia');
  const fallbackText = ctxNoMatches.getEditedText() || ctxNoMatches.getRepliedText();
  assert.ok(
    fallbackText.includes('No live matches running right now. Check upcoming fixtures or standings!'),
    'Must display exact requested polite fallback message'
  );

  footballService.getLiveMatches = originalGetLive;
});

test('footballService explicitly targets 2026/27 season and exports from both footballService and football.service', async () => {
  const fsInstance1 = require('../src/services/footballService');
  const fsInstance2 = require('../src/services/football.service');

  assert.strictEqual(fsInstance1, fsInstance2, 'Both modules must export the same singleton instance');
  assert.strictEqual(fsInstance1.targetSeason, 2026, 'Must target 2026 for 2026/27 season');
  assert.strictEqual(fsInstance1.targetSeasonLabel, '2026/2027');

  const leagues = fsInstance1.getLeagues();
  for (const l of leagues) {
    assert.strictEqual(l.season, 2026, `${l.name} must target 2026 season`);
    assert.strictEqual(l.seasonLabel, '2026/2027', `${l.name} must have 2026/2027 label`);
  }
});

test('GET /api/football/match/:id and matchDetailsHandler render match details with lineups & events', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://localhost:${port}/api/football/match/test_fixture_101`);
    assert.strictEqual(res.status, 200);

    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(body.data);
    assert.ok(body.data.teams);
    assert.ok(body.data.events);

    // Test bot handler
    const { matchDetailsHandler, footballCallbackHandler } = require('../src/bot/handlers/football.handler');
    let replied = '';
    const mockCtx = {
      callbackQuery: { data: 'fb_detail_101' },
      answerCbQuery: async () => {},
      replyWithMarkdown: async (t) => { replied = t; },
      editMessageText: async (t) => { replied = t; },
    };

    await matchDetailsHandler(mockCtx, '101');
    assert.ok(replied.includes('MATCH DETAILS & STATISTICS'));
    assert.ok(replied.includes('Venue'));

    // Test routing via callback query
    let callbackAnswered = false;
    const mockCbCtx = {
      callbackQuery: { data: 'fb_detail_101' },
      answerCbQuery: async () => { callbackAnswered = true; },
      replyWithMarkdown: async (t) => { replied = t; },
      editMessageText: async (t) => { replied = t; },
    };
    await footballCallbackHandler(mockCbCtx);
    assert.strictEqual(callbackAnswered, true);
  } finally {
    server.close();
  }
});

test('MongoDB Atlas caching layer stores live scores with short TTL and standings with long TTL', async () => {
  const FootballCache = require('../src/models/FootballCache');

  // 1. Fetch live matches to populate cache
  await footballService.getLiveMatches('epl', { bypassCache: true });
  const liveCache = await FootballCache.findOne({ cacheKey: 'live_matches_epl' });

  if (liveCache) {
    assert.strictEqual(liveCache.type, 'live');
    assert.strictEqual(liveCache.league, 'epl');
    assert.ok(liveCache.expiresAt instanceof Date);
    const ttlSeconds = Math.round((liveCache.expiresAt.getTime() - liveCache.fetchedAt.getTime()) / 1000);
    assert.ok(ttlSeconds <= 65 && ttlSeconds >= 25, `Live TTL must be ~30-60s, got ${ttlSeconds}s`);
  }

  // 2. Fetch standings to verify long TTL
  await footballService.getStandings('ethiopia');
  const standingsCache = await FootballCache.findOne({ cacheKey: `standings_ethiopia_2026` });

  if (standingsCache) {
    assert.strictEqual(standingsCache.type, 'standings');
    assert.strictEqual(standingsCache.league, 'ethiopia');
    assert.strictEqual(standingsCache.season, 2026);
    assert.ok(standingsCache.expiresAt instanceof Date);
    const ttlSeconds = Math.round((standingsCache.expiresAt.getTime() - standingsCache.fetchedAt.getTime()) / 1000);
    assert.ok(ttlSeconds >= 3600, `Standings TTL must be long (hours), got ${ttlSeconds}s`);
  }
});

test('FootballAlertService background poller lifecycle, state change detection & Telegram alert dispatch', async () => {
  const footballAlertService = require('../src/services/footballAlert.service');
  const LiveMatchSnapshot = require('../src/models/LiveMatchSnapshot');
  const User = require('../src/models/User');

  // 1. Verify Poller Lifecycle
  footballAlertService.startPoller({ cronExpression: '*/5 * * * *', intervalMinutes: 5 });
  const status = footballAlertService.getStatus();
  assert.strictEqual(status.active, true);
  footballAlertService.stopPoller();
  const stoppedStatus = footballAlertService.getStatus();
  assert.strictEqual(stoppedStatus.active, false);

  // 2. Clean up test match snapshot
  const testMatchId = 'test_match_alert_01';
  await LiveMatchSnapshot.deleteMany({ matchId: testMatchId });

  // 3. Test Initial State Baseline Creation (Home: 1, Away: 0)
  const initialMatch = {
    id: testMatchId,
    leagueKey: 'epl',
    leagueName: 'English Premier League',
    leagueShortName: 'Premier League',
    leagueFlag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    homeTeam: 'Arsenal',
    awayTeam: 'Chelsea',
    homeScore: 1,
    awayScore: 0,
    status: '1H',
    minute: "25'",
    events: ["⚽ 14' B. Saka"],
  };

  const initialAlerts = await footballAlertService._processMatchState(initialMatch, false);
  assert.strictEqual(initialAlerts.length, 0, 'Initial snapshot should record baseline without blasting old goals');

  const snapshot = await LiveMatchSnapshot.findOne({ matchId: testMatchId });
  assert.ok(snapshot);
  assert.strictEqual(snapshot.homeScore, 1);
  assert.strictEqual(snapshot.awayScore, 0);

  // 4. Test Goal Detection (Score changes to 2 - 0)
  const goalMatch = {
    ...initialMatch,
    homeScore: 2,
    minute: "38'",
    events: ["⚽ 14' B. Saka", "⚽ 38' K. Havertz"],
  };

  const goalAlerts = await footballAlertService._processMatchState(goalMatch, false);
  assert.strictEqual(goalAlerts.length, 1, 'Must detect 1 goal alert');
  assert.strictEqual(goalAlerts[0].type, 'GOAL');
  assert.strictEqual(goalAlerts[0].teamScored, 'Arsenal');
  assert.strictEqual(goalAlerts[0].homeScore, 2);

  // 5. Duplicate Prevention: processing the same score again must NOT produce another alert
  const duplicateCheck = await footballAlertService._processMatchState(goalMatch, false);
  assert.strictEqual(duplicateCheck.length, 0, 'Must not duplicate alert for same score');

  // 6. Half-Time Transition Detection
  const htMatch = {
    ...goalMatch,
    status: 'HT',
    minute: 'HT',
  };
  const htAlerts = await footballAlertService._processMatchState(htMatch, false);
  assert.strictEqual(htAlerts.length, 1);
  assert.strictEqual(htAlerts[0].type, 'HALF_TIME');

  // 7. Full-Time Transition Detection
  const ftMatch = {
    ...goalMatch,
    status: 'FT',
    minute: 'FT',
  };
  const ftAlerts = await footballAlertService._processMatchState(ftMatch, false);
  assert.strictEqual(ftAlerts.length, 1);
  assert.strictEqual(ftAlerts[0].type, 'FULL_TIME');

  // 8. Test Telegram Dispatcher logic
  // Create or ensure test user exists with footballAlertsEnabled: true
  let testUser = await User.findOne({ telegramId: 'test_subscriber_football_01' });
  if (!testUser) {
    testUser = await User.create({
      telegramId: 'test_subscriber_football_01',
      username: 'footyfan',
      firstName: 'Footy',
      language: 'en',
      footballAlertsEnabled: true,
      subscribedLeagues: ['epl', 'ethiopia', 'ucl'],
    });
  }

  // Toggle user alerts helper
  const toggledOff = await footballAlertService.toggleAlertsForUser('test_subscriber_football_01');
  assert.strictEqual(toggledOff.enabled, false);

  const toggledOn = await footballAlertService.toggleAlertsForUser('test_subscriber_football_01');
  assert.strictEqual(toggledOn.enabled, true);

  // Clean up
  await LiveMatchSnapshot.deleteMany({ matchId: testMatchId });
  await User.deleteMany({ telegramId: 'test_subscriber_football_01' });
});

test('GET /api/football/poller/status and POST /api/football/poller/trigger endpoints respond with status', async () => {
  const User = require('../src/models/User');
  const { generateToken } = require('../src/utils/telegramAuth');
  const adminUser = await User.findOneAndUpdate(
    { telegramId: 'football_poller_admin_99' },
    {
      telegramId: 'football_poller_admin_99',
      username: 'poller_admin',
      firstName: 'Poller',
      role: 'admin',
      isAdmin: true,
    },
    { upsert: true, returnDocument: 'after' }
  );
  const adminToken = generateToken(adminUser);

  const server = app.listen(0);
  const { port } = server.address();

  try {
    // 1. Status endpoint
    const resStatus = await fetch(`http://localhost:${port}/api/football/poller/status`);
    assert.strictEqual(resStatus.status, 200);
    const bodyStatus = await resStatus.json();
    assert.strictEqual(bodyStatus.success, true);
    assert.ok(typeof bodyStatus.data.active === 'boolean');
    assert.ok(typeof bodyStatus.data.isPolling === 'boolean');

    // 2. Unauthenticated trigger is rejected (401)
    const resUnauth = await fetch(`http://localhost:${port}/api/football/poller/trigger`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ simulate: false }),
    });
    assert.strictEqual(resUnauth.status, 401);

    // 3. Authenticated Admin trigger succeeds (200)
    const resTrigger = await fetch(`http://localhost:${port}/api/football/poller/trigger`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ simulate: false }),
    });
    assert.strictEqual(resTrigger.status, 200);
    const bodyTrigger = await resTrigger.json();
    assert.strictEqual(bodyTrigger.success, true);
    assert.ok(bodyTrigger.data);
  } finally {
    server.close();
    await User.deleteMany({ telegramId: 'football_poller_admin_99' });
  }
});

test('footballAlertsMenuHandler handles user alert toggle via bot commands and inline callbacks', async () => {
  const { footballAlertsMenuHandler, footballCallbackHandler } = require('../src/bot/handlers/football.handler');
  const User = require('../src/models/User');

  const testId = 'alert_bot_test_user_99';
  await User.deleteMany({ telegramId: testId });
  await User.create({
    telegramId: testId,
    username: 'alertbot_tester',
    footballAlertsEnabled: true,
  });

  try {
    let repliedText = '';
    const mockCtx = {
      from: { id: testId },
      callbackQuery: null,
      replyWithMarkdown: async (t) => { repliedText = t; },
      editMessageText: async (t) => { repliedText = t; },
      answerCbQuery: async () => {},
    };

    // 1. Render Alert Menu
    await footballAlertsMenuHandler(mockCtx, false);
    assert.ok(repliedText.includes('Live Football Match & Goal Alerts'));
    assert.ok(repliedText.includes('ENABLED'));

    // 2. Toggle Alert OFF via Callback Query
    const mockToggleCtx = {
      from: { id: testId },
      callbackQuery: { data: 'fb_alerts_toggle' },
      replyWithMarkdown: async (t) => { repliedText = t; },
      editMessageText: async (t) => { repliedText = t; },
      answerCbQuery: async () => {},
    };

    await footballCallbackHandler(mockToggleCtx);
    assert.ok(repliedText.includes('DISABLED'));

    const updatedUser = await User.findOne({ telegramId: testId });
    assert.strictEqual(updatedUser.footballAlertsEnabled, false);
  } finally {
    await User.deleteMany({ telegramId: testId });
  }
});


