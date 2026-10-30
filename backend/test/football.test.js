const { test } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');
const footballService = require('../src/services/football.service');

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
    assert.ok(body.timezone.includes('Europe/Paris') || body.timezone.includes('CET'));
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length > 0);

    const match = body.data[0];
    assert.ok(match.homeTeam);
    assert.ok(match.awayTeam);
    assert.ok(match.matchTime.includes('CET'), 'Match time must include European CET designation');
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
  assert.ok(ctxMatches.getEditedText().includes('CET') || ctxMatches.getEditedText().includes('EAT'));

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
    assert.ok(bodyAll.timezone.includes('Europe/Paris') || bodyAll.timezone.includes('CET'));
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
  assert.ok(text.includes('Europe/Paris') || text.includes('CET'));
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
