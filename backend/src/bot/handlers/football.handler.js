const { Markup } = require('telegraf');
const footballService = require('../../services/footballService');
const User = require('../../models/User');

/**
 * Main Football Center Menu - League Selection
 */
const footballMenuHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const text = [
    '⚽ *Football Center — 2026/2027 Live Scores & Leagues*',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
    'Stay updated with real-time standings, live match tracking, fixtures, and top goalscorers for the 2026/27 season.',
    '',
    '🕒 *Kickoff times in USA Eastern Time (ET) • EAT secondary*.',
    '',
    '🏆 *Select a League or view all live fixtures:*',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [Markup.button.callback('🔴 Live Scores (All Leagues)', 'fb_live_all')],
    [Markup.button.callback('🇪🇹 Ethiopian Premier League', 'fb_league_ethiopia')],
    [Markup.button.callback('🏴󠁧󠁢󠁥󠁮󠁧󠁿 English Premier League', 'fb_league_epl')],
    [Markup.button.callback('🏆 UEFA Champions League', 'fb_league_ucl')],
    [
      Markup.button.callback('🔔 Live Goal Alerts', 'fb_alerts_menu'),
      Markup.button.callback('🎛️ Main Menu', 'menu_main'),
    ],
  ]);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(text, {
        parse_mode: 'Markdown',
        ...keyboard,
      });
      return;
    } catch (e) {
      console.warn('⚠️ [Football] Failed to edit message, falling back to new reply:', e.message);
    }
  }

  return ctx.replyWithMarkdown(text, keyboard);
};

/**
 * League Sub-Menu (Standings, Matches, Top Scorers)
 */
const leagueSubMenuHandler = async (ctx, leagueKey) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const league = footballService.getLeagueInfo(leagueKey);
  if (!league) {
    return footballMenuHandler(ctx);
  }

  const text = [
    `${league.flag} *${league.name}*`,
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
    `ℹ️ *Overview:* ${league.description}`,
    `🕒 *Timezone:* \`America/New_York (ET) • Africa/Addis_Ababa (EAT)\``,
    '',
    'Select what you want to check below:',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('🔴 Live Matches', `fb_live_${league.key}`),
      Markup.button.callback('📊 Standings / Table', `fb_table_${league.key}`),
    ],
    [
      Markup.button.callback('⚽ Fixtures & Results', `fb_matches_${league.key}`),
      Markup.button.callback('👟 Top Scorers', `fb_scorers_${league.key}`),
    ],
    [
      Markup.button.callback('⬅️ Other Leagues', 'fb_menu'),
      Markup.button.callback('🎛️ Main Menu', 'menu_main'),
    ],
  ]);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(text, {
        parse_mode: 'Markdown',
        ...keyboard,
      });
      return;
    } catch (e) {}
  }

  return ctx.replyWithMarkdown(text, keyboard);
};

/**
 * Format and send League Standings
 */
const leagueStandingsHandler = async (ctx, leagueKey) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const league = footballService.getLeagueInfo(leagueKey);
  if (!league) {
    return footballMenuHandler(ctx);
  }

  try {
    const result = await footballService.getStandings(leagueKey);
    const standings = result.standings || [];

    const lines = [
      `${league.flag} *${league.shortName} — Standings (${league.seasonLabel || '2026/2027'})*`,
      '━━━━━━━━━━━━━━━━━━━━━━━━━',
      '```',
      '#  Team             P   GD  Pts',
      '--------------------------------',
    ];

    standings.slice(0, 10).forEach((item) => {
      const rankStr = String(item.rank).padEnd(2, ' ');
      // Truncate team name to 15 chars for clean mobile alignment
      const teamName = item.team.length > 15 ? item.team.substring(0, 14) + '…' : item.team;
      const teamStr = teamName.padEnd(16, ' ');
      const pStr = String(item.played).padStart(2, ' ');
      const gdSign = item.goalDifference > 0 ? `+${item.goalDifference}` : `${item.goalDifference}`;
      const gdStr = gdSign.padStart(4, ' ');
      const ptsStr = String(item.points).padStart(3, ' ');

      lines.push(`${rankStr} ${teamStr} ${pStr} ${gdStr} ${ptsStr}`);
    });

    lines.push('```');
    lines.push(`🕒 *Last Updated:* \`${result.source === 'cache' ? 'Cached (Atlas)' : 'Live / Synced'}\``);
    lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━');

    const keyboard = Markup.inlineKeyboard([
      [
        Markup.button.callback('⚽ Scores & Fixtures', `fb_matches_${league.key}`),
        Markup.button.callback('👟 Top Scorers', `fb_scorers_${league.key}`),
      ],
      [
        Markup.button.callback(`🔄 Refresh Table`, `fb_table_${league.key}`),
        Markup.button.callback(`⬅️ Back to ${league.shortName}`, `fb_league_${league.key}`),
      ],
      [
        Markup.button.callback('⚽ All Leagues', 'fb_menu'),
        Markup.button.callback('🎛️ Main Menu', 'menu_main'),
      ],
    ]);

    const messageText = lines.join('\n');

    if (ctx.callbackQuery) {
      try {
        await ctx.editMessageText(messageText, {
          parse_mode: 'Markdown',
          ...keyboard,
        });
        return;
      } catch (e) {}
    }

    return ctx.replyWithMarkdown(messageText, keyboard);
  } catch (err) {
    console.error(`❌ [Football Handler] Error loading standings for ${leagueKey}:`, err.message);
    const errorMsg = [
      '⚠️ *Football data is currently updating. Please try again shortly.*',
      '',
      `We encountered a temporary rate limit or sync delay with ${league.name} tables.`,
    ].join('\n');

    const errKeyboard = Markup.inlineKeyboard([
      [Markup.button.callback('🔄 Try Again', `fb_table_${leagueKey}`)],
      [Markup.button.callback('⬅️ Back to Leagues', 'fb_menu')],
    ]);

    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(errorMsg, { parse_mode: 'Markdown', ...errKeyboard });
      } catch (e) {}
    }
    return ctx.replyWithMarkdown(errorMsg, errKeyboard);
  }
};

/**
 * Format and send Recent Scores and Upcoming Fixtures
 */
const leagueMatchesHandler = async (ctx, leagueKey) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const league = footballService.getLeagueInfo(leagueKey);
  if (!league) {
    return footballMenuHandler(ctx);
  }

  try {
    const result = await footballService.getMatches(leagueKey);
    const matches = result.matches || [];

    const lines = [
      `${league.flag} *${league.shortName} — Scores & Fixtures*`,
      '━━━━━━━━━━━━━━━━━━━━━━━━━',
      '🕒 *Kickoff times in USA Eastern Time (ET) • EAT secondary*',
      '',
    ];

    if (matches.length === 0) {
      lines.push('ℹ️ No recent matches or scheduled fixtures found.');
    } else {
      matches.forEach((m, idx) => {
        const homeClean = (m.homeTeam || 'Home').replace(/[_*`\[\]]/g, '');
        const awayClean = (m.awayTeam || 'Away').replace(/[_*`\[\]]/g, '');
        const isFinished = m.status === 'FT';
        const isLive = ['1H', '2H', 'HT', 'LIVE'].includes(m.status);

        if (isFinished) {
          lines.push(`*${homeClean}* ${m.homeScore} - ${m.awayScore} *${awayClean}*`);
          lines.push(`🏁 \`FT\` • 📅 ${m.matchTime}`);
        } else if (isLive) {
          lines.push(`🔴 *${homeClean}* ${m.homeScore ?? 0} - ${m.awayScore ?? 0} *${awayClean}*`);
          lines.push(`⏱️ \`LIVE (${m.status})\` • 📅 ${m.matchTime}`);
        } else {
          lines.push(`*${homeClean}* vs *${awayClean}*`);
          lines.push(`⏳ \`Upcoming\` • 📅 ${m.matchTime}`);
        }

        if (idx < matches.length - 1) {
          lines.push('─────────────────────────');
        }
      });
    }

    lines.push('');
    lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━');

    const keyboard = Markup.inlineKeyboard([
      [
        Markup.button.callback('📊 Standings', `fb_table_${league.key}`),
        Markup.button.callback('👟 Top Scorers', `fb_scorers_${league.key}`),
      ],
      [
        Markup.button.callback('🔄 Refresh Scores', `fb_matches_${league.key}`),
        Markup.button.callback(`⬅️ Back to ${league.shortName}`, `fb_league_${league.key}`),
      ],
      [
        Markup.button.callback('⚽ All Leagues', 'fb_menu'),
        Markup.button.callback('🎛️ Main Menu', 'menu_main'),
      ],
    ]);

    const messageText = lines.join('\n');

    if (ctx.callbackQuery) {
      try {
        await ctx.editMessageText(messageText, {
          parse_mode: 'Markdown',
          ...keyboard,
        });
        return;
      } catch (e) {}
    }

    return ctx.replyWithMarkdown(messageText, keyboard);
  } catch (err) {
    console.error(`❌ [Football Handler] Error loading matches for ${leagueKey}:`, err.message);
    const errorMsg = [
      '⚠️ *Football data is currently updating. Please try again shortly.*',
      '',
      `We encountered a temporary rate limit or sync delay with ${league.name} matches.`,
    ].join('\n');

    const errKeyboard = Markup.inlineKeyboard([
      [Markup.button.callback('🔄 Try Again', `fb_matches_${leagueKey}`)],
      [Markup.button.callback('⬅️ Back to Leagues', 'fb_menu')],
    ]);

    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(errorMsg, { parse_mode: 'Markdown', ...errKeyboard });
      } catch (e) {}
    }
    return ctx.replyWithMarkdown(errorMsg, errKeyboard);
  }
};

/**
 * Format and send Top Scorers
 */
const leagueTopScorersHandler = async (ctx, leagueKey) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const league = footballService.getLeagueInfo(leagueKey);
  if (!league) {
    return footballMenuHandler(ctx);
  }

  try {
    const result = await footballService.getTopScorers(leagueKey);
    const scorers = result.topScorers || [];

    const lines = [
      `👟 *${league.name} — Top Goalscorers*`,
      '━━━━━━━━━━━━━━━━━━━━━━━━━',
    ];

    if (scorers.length === 0) {
      lines.push('ℹ️ No top scorer data currently available.');
    } else {
      scorers.slice(0, 8).forEach((s) => {
        const medal = s.rank === 1 ? '🥇' : s.rank === 2 ? '🥈' : s.rank === 3 ? '🥉' : `${s.rank}.`;
        const playerClean = (s.player || 'Player').replace(/[_*`\[\]]/g, '');
        const teamClean = (s.team || 'Team').replace(/[_*`\[\]]/g, '');
        const assistsText = s.assists !== undefined && s.assists !== null ? ` (${s.assists} assists)` : '';

        lines.push(`${medal} *${playerClean}* — \`${s.goals} Goals\`${assistsText}`);
        lines.push(`   🏟️ ${teamClean}`);
      });
    }

    lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━');

    const keyboard = Markup.inlineKeyboard([
      [
        Markup.button.callback('📊 Standings', `fb_table_${league.key}`),
        Markup.button.callback('⚽ Scores & Fixtures', `fb_matches_${league.key}`),
      ],
      [
        Markup.button.callback('🔄 Refresh Scorers', `fb_scorers_${league.key}`),
        Markup.button.callback(`⬅️ Back to ${league.shortName}`, `fb_league_${league.key}`),
      ],
      [
        Markup.button.callback('⚽ All Leagues', 'fb_menu'),
        Markup.button.callback('🎛️ Main Menu', 'menu_main'),
      ],
    ]);

    const messageText = lines.join('\n');

    if (ctx.callbackQuery) {
      try {
        await ctx.editMessageText(messageText, {
          parse_mode: 'Markdown',
          ...keyboard,
        });
        return;
      } catch (e) {}
    }

    return ctx.replyWithMarkdown(messageText, keyboard);
  } catch (err) {
    console.error(`❌ [Football Handler] Error loading scorers for ${leagueKey}:`, err.message);
    const errorMsg = [
      '⚠️ *Football data is currently updating. Please try again shortly.*',
      '',
      `We encountered a temporary rate limit or sync delay with ${league.name} top scorers.`,
    ].join('\n');

    const errKeyboard = Markup.inlineKeyboard([
      [Markup.button.callback('🔄 Try Again', `fb_scorers_${leagueKey}`)],
      [Markup.button.callback('⬅️ Back to Leagues', 'fb_menu')],
    ]);

    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(errorMsg, { parse_mode: 'Markdown', ...errKeyboard });
      } catch (e) {}
    }
    return ctx.replyWithMarkdown(errorMsg, errKeyboard);
  }
};

/**
 * Format and send Real-Time Live Matches across leagues with Instant Refresh
 */
const leagueLiveMatchesHandler = async (ctx, leagueKey = 'all') => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery('🔄 Live scores updated!', { show_alert: false });
    } catch (e) {}
  }

  const league = leagueKey !== 'all' ? footballService.getLeagueInfo(leagueKey) : null;
  const leagueTitle = league ? `${league.flag} ${league.name}` : '⚽ English Premier League, Ethiopian PL & UCL';

  try {
    const result = await footballService.getLiveMatches(leagueKey === 'all' ? null : leagueKey);
    const matches = result.matches || [];
    const hasLive = result.hasLiveMatches && matches.length > 0;

    const timeET = new Date().toLocaleTimeString('en-US', {
      timeZone: 'America/New_York',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
    const timeEAT = new Date().toLocaleTimeString('en-GB', {
      timeZone: 'Africa/Addis_Ababa',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    const lines = [
      '🔴 *LIVE MATCH TRACKER* ⚽',
      '━━━━━━━━━━━━━━━━━━━━━━━━━',
      `🏆 *Coverage:* ${leagueTitle}`,
      `🕒 *Timezone:* \`America/New_York (ET) • Africa/Addis_Ababa (EAT)\``,
      `⏱️ *Last Synced:* \`${timeET} ET (${timeEAT} EAT)\` • *TTL:* \`60s\``,
      '',
    ];

    if (!hasLive) {
      lines.push('ℹ️ *No live matches running right now. Check upcoming fixtures or standings!*');
      lines.push('');
      lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━');

      const keyboard = Markup.inlineKeyboard([
        [Markup.button.callback('🔄 Refresh', `fb_live_refresh_${leagueKey}`)],
        [
          Markup.button.callback('📅 Upcoming Fixtures', league ? `fb_matches_${league.key}` : 'fb_matches_epl'),
          Markup.button.callback('📊 Standings', league ? `fb_table_${league.key}` : 'fb_table_epl'),
        ],
        [
          Markup.button.callback('⚽ All Leagues', 'fb_menu'),
          Markup.button.callback('🎛️ Main Menu', 'menu_main'),
        ],
      ]);

      const messageText = lines.join('\n');
      if (ctx.callbackQuery) {
        try {
          await ctx.editMessageText(messageText, { parse_mode: 'Markdown', ...keyboard });
          return;
        } catch (e) {
          if (e.message && e.message.includes('message is not modified')) return;
        }
      }
      return ctx.replyWithMarkdown(messageText, keyboard);
    }

    // Format each active match into a clean card layout:
    // ⚽ [Home Team] vs [Away Team]
    // Score: [Home Goals] - [Away Goals]
    // Status: ⏱️ [Minute]' / [Half-Time/Full-Time]
    matches.forEach((m, idx) => {
      const homeClean = (m.homeTeam || 'Home').replace(/[_*`\[\]]/g, '');
      const awayClean = (m.awayTeam || 'Away').replace(/[_*`\[\]]/g, '');
      const flag = m.leagueFlag || '⚽';
      const roundClean = (m.round || '').replace(/[_*`\[\]]/g, '');
      const lName = (m.leagueShortName || m.leagueName || 'League').replace(/[_*`\[\]]/g, '');

      lines.push(`${flag} *${lName}*${roundClean ? ` • ${roundClean}` : ''}`);
      lines.push(`⚽ *${homeClean}* vs *${awayClean}*`);
      lines.push(`Score: *${m.homeScore}* - *${m.awayScore}*`);
      lines.push(`Status: ⏱️ \`${m.minute || m.status}\` (${m.status})`);

      if (Array.isArray(m.events) && m.events.length > 0) {
        lines.push(`⚡ *Key Events:* ${m.events.join(' • ')}`);
      }

      if (idx < matches.length - 1) {
        lines.push('─────────────────────────');
      }
    });

    lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━');

    const keyboard = Markup.inlineKeyboard([
      [Markup.button.callback('🔄 Refresh Live Scores', `fb_live_refresh_${leagueKey}`)],
      [
        Markup.button.callback('📊 Standings / Table', league ? `fb_table_${league.key}` : 'fb_table_epl'),
        Markup.button.callback('📅 Fixtures', league ? `fb_matches_${league.key}` : 'fb_matches_epl'),
      ],
      [
        Markup.button.callback('👟 Top Scorers', league ? `fb_scorers_${league.key}` : 'fb_scorers_epl'),
        Markup.button.callback('⬅️ Other Leagues', 'fb_menu'),
      ],
      [Markup.button.callback('🎛️ Main Menu', 'menu_main')],
    ]);

    const messageText = lines.join('\n');
    if (ctx.callbackQuery) {
      try {
        await ctx.editMessageText(messageText, { parse_mode: 'Markdown', ...keyboard });
        return;
      } catch (e) {
        if (e.message && e.message.includes('message is not modified')) return;
      }
    }
    return ctx.replyWithMarkdown(messageText, keyboard);
  } catch (err) {
    console.error(`❌ [Football Handler] Error loading live matches for ${leagueKey}:`, err.message);
    const errorMsg = [
      '⚠️ *Football data is currently updating. Please try again shortly.*',
      '',
      `Temporary rate limit or sync delay with live match tracking.`,
    ].join('\n');

    const errKeyboard = Markup.inlineKeyboard([
      [Markup.button.callback('🔄 Try Again', `fb_live_refresh_${leagueKey}`)],
      [Markup.button.callback('⬅️ Back to Leagues', 'fb_menu')],
    ]);

    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(errorMsg, { parse_mode: 'Markdown', ...errKeyboard });
      } catch (e) {}
    }
    return ctx.replyWithMarkdown(errorMsg, errKeyboard);
  }
};

/**
 * Football Center Live Goal & Status Alert Toggle Menu
 */
const footballAlertsMenuHandler = async (ctx, toggle = false) => {
  const telegramId = String(ctx.from?.id || '');
  let user = null;
  if (telegramId) {
    user = await User.findOne({ telegramId });
  }

  let isEnabled = user ? user.footballAlertsEnabled !== false : true;

  if (toggle && user) {
    user.footballAlertsEnabled = !isEnabled;
    await user.save();
    isEnabled = user.footballAlertsEnabled;
  }

  if (ctx.callbackQuery) {
    try {
      if (toggle) {
        await ctx.answerCbQuery(isEnabled ? '🔔 Live Goal Alerts Activated!' : '🔕 Live Goal Alerts Deactivated', { show_alert: false });
      } else {
        await ctx.answerCbQuery();
      }
    } catch (e) {}
  }

  const statusEmoji = isEnabled ? '🔔' : '🔕';
  const statusText = isEnabled ? '*ENABLED*' : '*DISABLED*';

  const text = [
    '🔔 *Live Football Match & Goal Alerts (2026/27)*',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
    `Status: ${statusEmoji} ${statusText}`,
    '',
    isEnabled
      ? '✅ *Active:* You will receive real-time push alerts whenever a goal is scored, half-time, or full-time is reached in the 2026/27 Premier League, Ethiopian Premier League, or UEFA Champions League.'
      : '❌ *Muted:* Live score change alerts are currently disabled for your account. Turn them back on below to stay updated.',
    '',
    '⏱️ *Polling Interval:* Checked automatically every 2 minutes by the background worker.',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback(
        isEnabled ? '🔕 Turn Alerts OFF' : '🔔 Turn Alerts ON',
        'fb_alerts_toggle'
      ),
    ],
    [
      Markup.button.callback('🔴 Live Matches', 'fb_live_all'),
      Markup.button.callback('⚽ Football Center', 'fb_menu'),
    ],
    [Markup.button.callback('🎛️ Main Menu', 'menu_main')],
  ]);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
      return;
    } catch (e) {
      if (e.message && e.message.includes('message is not modified')) return;
    }
  }
  return ctx.replyWithMarkdown(text, keyboard);
};

/**
 * Format and send Match Details (Lineup, events, venue)
 */
const matchDetailsHandler = async (ctx, fixtureId) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  try {
    const result = await footballService.getMatchDetails(fixtureId);
    const m = result.data;

    const lines = [
      '📋 *MATCH DETAILS & STATISTICS*',
      '━━━━━━━━━━━━━━━━━━━━━━━━━',
      `⚽ *${m.teams?.home?.name || 'Home'}* ${m.teams?.home?.score ?? 0} - ${m.teams?.away?.score ?? 0} *${m.teams?.away?.name || 'Away'}*`,
      `⏱️ *Status:* \`${m.status || 'FT'}\` (${m.elapsed ? `${m.elapsed}'` : 'Full Time'})`,
      `🏟️ *Venue:* \`${m.venue || 'Stadium'}${m.city ? `, ${m.city}` : ''}\``,
      `👨‍⚖️ *Referee:* \`${m.referee || 'Not specified'}\``,
      `📅 *Date:* \`${m.date}\``,
      '',
    ];

    if (Array.isArray(m.events) && m.events.length > 0) {
      lines.push('⚡ *Key Match Events:*');
      m.events.slice(0, 8).forEach((e) => {
        const icon = e.type === 'Goal' ? '⚽' : e.type === 'Card' ? '🟨' : '🔄';
        lines.push(`  ${icon} \`${e.time}'\` *${e.player || 'Player'}* (${e.team || ''}) - ${e.detail || e.type}`);
      });
      lines.push('');
    }

    if (Array.isArray(m.lineups) && m.lineups.length > 0) {
      lines.push('👥 *Formations & Lineups:*');
      m.lineups.forEach((l) => {
        lines.push(`  📌 *${l.team}* (${l.formation || 'Standard'}):`);
        if (Array.isArray(l.startXI) && l.startXI.length > 0) {
          lines.push(`     ${l.startXI.slice(0, 6).join(', ')}...`);
        }
      });
      lines.push('');
    }

    lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━');

    const keyboard = Markup.inlineKeyboard([
      [Markup.button.callback('🔴 Live Matches', 'fb_live_all')],
      [Markup.button.callback('⚽ All Leagues', 'fb_menu'), Markup.button.callback('🎛️ Main Menu', 'menu_main')],
    ]);

    const messageText = lines.join('\n');
    if (ctx.callbackQuery) {
      try {
        await ctx.editMessageText(messageText, { parse_mode: 'Markdown', ...keyboard });
        return;
      } catch (e) {
        if (e.message && e.message.includes('message is not modified')) return;
      }
    }
    return ctx.replyWithMarkdown(messageText, keyboard);
  } catch (err) {
    console.error(`❌ [Football Handler] Error loading match details for ${fixtureId}:`, err.message);
    const errorMsg = [
      '⚠️ *Match details are currently updating. Please try again shortly.*',
      '',
      `Unable to load details for this fixture right now.`,
    ].join('\n');

    const errKeyboard = Markup.inlineKeyboard([
      [Markup.button.callback('🔴 Live Matches', 'fb_live_all')],
      [Markup.button.callback('⬅️ Back to Leagues', 'fb_menu')],
    ]);

    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(errorMsg, { parse_mode: 'Markdown', ...errKeyboard });
      } catch (e) {}
    }
    return ctx.replyWithMarkdown(errorMsg, errKeyboard);
  }
};

/**
 * Master callback dispatcher for all fb_* inline actions
 */
const footballCallbackHandler = async (ctx) => {
  const data = ctx.callbackQuery?.data || '';
  try {
    await ctx.answerCbQuery();
  } catch (e) {}

  if (data === 'fb_menu' || data === 'menu_football') {
    return footballMenuHandler(ctx);
  }

  // Live Matches: fb_live, fb_live_all, fb_live_<ethiopia|epl|ucl>
  if (data === 'fb_live' || data === 'fb_live_all') {
    return leagueLiveMatchesHandler(ctx, 'all');
  }

  // Live Alerts Menu & Toggle
  if (data === 'fb_alerts_menu') {
    return footballAlertsMenuHandler(ctx, false);
  }
  if (data === 'fb_alerts_toggle') {
    return footballAlertsMenuHandler(ctx, true);
  }

  // Refresh Live Matches: fb_live_refresh_<all|ethiopia|epl|ucl>
  if (data.startsWith('fb_live_refresh_')) {
    const leagueKey = data.replace('fb_live_refresh_', '');
    return leagueLiveMatchesHandler(ctx, leagueKey);
  }

  // Live Matches for specific league: fb_live_<ethiopia|epl|ucl>
  if (data.startsWith('fb_live_')) {
    const leagueKey = data.replace('fb_live_', '');
    return leagueLiveMatchesHandler(ctx, leagueKey);
  }

  // Match Details: fb_detail_<fixtureId>
  if (data.startsWith('fb_detail_')) {
    const fixtureId = data.replace('fb_detail_', '');
    return matchDetailsHandler(ctx, fixtureId);
  }

  // League Sub-Menu: fb_league_<ethiopia|epl|ucl>
  if (data.startsWith('fb_league_')) {
    const leagueKey = data.replace('fb_league_', '');
    return leagueSubMenuHandler(ctx, leagueKey);
  }

  // Standings: fb_table_<ethiopia|epl|ucl>
  if (data.startsWith('fb_table_')) {
    const leagueKey = data.replace('fb_table_', '');
    return leagueStandingsHandler(ctx, leagueKey);
  }

  // Matches / Scores: fb_matches_<ethiopia|epl|ucl>
  if (data.startsWith('fb_matches_')) {
    const leagueKey = data.replace('fb_matches_', '');
    return leagueMatchesHandler(ctx, leagueKey);
  }

  // Top Scorers: fb_scorers_<ethiopia|epl|ucl>
  if (data.startsWith('fb_scorers_')) {
    const leagueKey = data.replace('fb_scorers_', '');
    return leagueTopScorersHandler(ctx, leagueKey);
  }

  return footballMenuHandler(ctx);
};

module.exports = {
  footballMenuHandler,
  leagueSubMenuHandler,
  leagueStandingsHandler,
  leagueMatchesHandler,
  leagueTopScorersHandler,
  leagueLiveMatchesHandler,
  matchDetailsHandler,
  footballAlertsMenuHandler,
  footballCallbackHandler,
};
