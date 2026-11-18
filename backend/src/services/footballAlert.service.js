const cron = require('node-cron');
const config = require('../config/env');
const footballService = require('./footballService');
const LiveMatchSnapshot = require('../models/LiveMatchSnapshot');
const User = require('../models/User');

class FootballAlertService {
  constructor() {
    this.cronTask = null;
    this.intervalId = null;
    this.isPolling = false;
    this.pollCount = 0;
    this.lastPollTime = null;
    this.lastPollResult = null;
  }

  /**
   * Start the automated background polling worker
   */
  startPoller({ cronExpression, intervalMinutes } = {}) {
    if (this.cronTask || this.intervalId) {
      console.log('ℹ️  [Football Poller] Poller is already active.');
      return;
    }

    const cronExpr = cronExpression || config.football?.pollCron || '*/2 * * * *'; // Every 2 minutes
    const intMinutes = intervalMinutes || config.football?.pollIntervalMinutes || 2;

    console.log(`⏱️  [Football Poller] Initializing background live football poller...`);
    console.log(`📅 [Football Poller] Cron schedule: "${cronExpr}" (~every ${intMinutes} mins)`);
    if (!footballService.isApiAvailable()) {
      console.log('ℹ️  [Football Poller] Status: FOOTBALL_API_KEY is not configured or paused. Using curated/cached match feeds.');
    }

    try {
      this.cronTask = cron.schedule(cronExpr, async () => {
        await this.pollActiveMatches();
      });
      console.log('✅ [Football Poller] Cron worker successfully scheduled.');
    } catch (err) {
      console.warn(`⚠️ [Football Poller] Cron schedule failed (${err.message}). Falling back to setInterval.`);
      const intervalMs = Math.max(1, intMinutes) * 60 * 1000;
      this.intervalId = setInterval(async () => {
        await this.pollActiveMatches();
      }, intervalMs);
      console.log(`✅ [Football Poller] Fallback interval worker active (every ${intMinutes}m).`);
    }

    // Run first check on launch after a brief 5-second warmup
    setTimeout(() => {
      this.pollActiveMatches().catch((err) => {
        console.warn('⚠️ [Football Poller] Initial warmup check error:', err.message);
      });
    }, 5000);
  }

  /**
   * Gracefully stop the poller
   */
  stopPoller() {
    if (this.cronTask) {
      this.cronTask.stop();
      this.cronTask = null;
      console.log('🛑 [Football Poller] Cron worker stopped.');
    }
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log('🛑 [Football Poller] Interval worker stopped.');
    }
  }

  /**
   * Master polling execution cycle
   */
  async pollActiveMatches({ simulate = false, forceDispatch = false } = {}) {
    if (this.isPolling) {
      console.log('⏳ [Football Poller] Previous polling run still in progress, skipping cycle.');
      return null;
    }

    this.isPolling = true;
    this.pollCount++;
    this.lastPollTime = new Date();

    try {
      // Safety gate: never dispatch alerts from simulated/curated data when the real
      // sports API is not configured. Without this, the curated live-match fallback
      // would send fake goal alerts to real subscribers on every polling cycle.
      if (!footballService.isApiAvailable()) {
        if (this.pollCount % 10 === 1) {
          console.log(`ℹ️  [Football Poller] Cycle #${this.pollCount}: FOOTBALL_API_KEY not configured — live alert dispatch paused to avoid sending simulated notifications.`);
        }
        this.lastPollResult = { activeMatchesCount: 0, alertsDetected: 0, dispatchedCount: 0, apiAvailable: false };
        return this.lastPollResult;
      }

      // 1. Fetch current live matches (EPL, Ethiopian PL, UCL) for 2026/27 season
      // By default bypassCache to guarantee fresh score checks from sports API
      const liveResult = await footballService.getLiveMatches('all', {
        allowSimulation: simulate,
        bypassCache: true,
      });

      const activeMatches = Array.isArray(liveResult?.matches) ? liveResult.matches : [];
      const hasLiveMatches = activeMatches.length > 0;

      if (!hasLiveMatches) {
        // Log periodically every 5 cycles when idle to avoid console spam
        if (this.pollCount % 5 === 1) {
          console.log(`⚽ [Football Poller] Cycle #${this.pollCount}: No live matches currently in progress.`);
        }
        this.lastPollResult = { activeMatchesCount: 0, alertsDetected: 0, dispatchedCount: 0 };
        return this.lastPollResult;
      }

      console.log(`⚽ [Football Poller] Cycle #${this.pollCount}: Monitoring ${activeMatches.length} active match(es)...`);

      // 2. State Change & Goal Alert Detection
      const detectedAlerts = [];

      for (const match of activeMatches) {
        const alertsForMatch = await this._processMatchState(match, forceDispatch);
        if (alertsForMatch.length > 0) {
          detectedAlerts.push(...alertsForMatch);
        }
      }

      // 3. Dispatch Alerts via Telegram to Subscribed Users
      let totalDispatched = 0;
      if (detectedAlerts.length > 0) {
        console.log(`🚨 [Football Poller] Detected ${detectedAlerts.length} new event alert(s)! Dispatching notifications...`);
        for (const alert of detectedAlerts) {
          const count = await this.dispatchTelegramAlert(alert);
          totalDispatched += count;
        }
        console.log(`✅ [Football Poller] Successfully dispatched ${detectedAlerts.length} alert(s) to ${totalDispatched} subscriber deliveries.`);
      }

      this.lastPollResult = {
        activeMatchesCount: activeMatches.length,
        alertsDetected: detectedAlerts.length,
        dispatchedCount: totalDispatched,
      };

      return this.lastPollResult;
    } catch (error) {
      console.error(`❌ [Football Poller] Cycle #${this.pollCount} execution error:`, error.message);
      return null;
    } finally {
      this.isPolling = false;
    }
  }

  /**
   * Process a single match, detect state transitions (Goal, HT, FT), and update snapshot in MongoDB
   */
  async _processMatchState(match, forceDispatch = false) {
    const alerts = [];
    const matchId = String(match.id);
    const homeScore = Number(match.homeScore) || 0;
    const awayScore = Number(match.awayScore) || 0;
    const status = String(match.status || 'LIVE');
    const minute = String(match.minute || '');
    const events = Array.isArray(match.events) ? match.events : [];

    try {
      let snapshot = await LiveMatchSnapshot.findOne({ matchId });

      if (!snapshot) {
        // Initial snapshot creation: record baseline score so we don't falsely alert on historical scores
        const initialSentAlerts = [];
        if (homeScore > 0) initialSentAlerts.push(`GOAL_${matchId}_H_${homeScore}`);
        if (awayScore > 0) initialSentAlerts.push(`GOAL_${matchId}_A_${awayScore}`);
        if (status === 'HT') initialSentAlerts.push(`STATUS_${matchId}_HT`);
        if (status === 'FT') initialSentAlerts.push(`STATUS_${matchId}_FT`);

        snapshot = await LiveMatchSnapshot.create({
          matchId,
          leagueKey: match.leagueKey || 'all',
          leagueName: match.leagueName || 'League',
          leagueFlag: match.leagueFlag || '⚽',
          homeTeam: match.homeTeam,
          awayTeam: match.awayTeam,
          homeScore,
          awayScore,
          status,
          minute,
          events,
          sentAlerts: forceDispatch ? [] : initialSentAlerts,
          lastPolledAt: new Date(),
        });

        // If forceDispatch is requested (e.g. for testing/demo), generate alert immediately
        if (forceDispatch) {
          alerts.push({
            type: 'GOAL',
            teamScored: match.homeTeam,
            match,
            homeScore,
            awayScore,
            minute,
            headline: `⚽ GOAL! ${match.homeTeam} ${homeScore} - ${awayScore} ${match.awayTeam}`,
            signature: `FORCE_${matchId}_${Date.now()}`,
          });
        }

        return alerts;
      }

      // Check for Goal Scored by Home Team
      if (homeScore > snapshot.homeScore) {
        const goalSignature = `GOAL_${matchId}_H_${homeScore}`;
        if (!snapshot.sentAlerts.includes(goalSignature)) {
          const latestEvent = events.find((e) => typeof e === 'string' && e.includes('⚽')) || '';
          alerts.push({
            type: 'GOAL',
            scoringSide: 'home',
            teamScored: match.homeTeam,
            match,
            homeScore,
            awayScore,
            prevHomeScore: snapshot.homeScore,
            prevAwayScore: snapshot.awayScore,
            minute,
            eventDetail: latestEvent,
            headline: `⚽ GOAL! ${match.homeTeam} [${homeScore}] - ${awayScore} ${match.awayTeam}`,
            signature: goalSignature,
          });
          snapshot.sentAlerts.push(goalSignature);
        }
      }

      // Check for Goal Scored by Away Team
      if (awayScore > snapshot.awayScore) {
        const goalSignature = `GOAL_${matchId}_A_${awayScore}`;
        if (!snapshot.sentAlerts.includes(goalSignature)) {
          const latestEvent = events.find((e) => typeof e === 'string' && e.includes('⚽')) || '';
          alerts.push({
            type: 'GOAL',
            scoringSide: 'away',
            teamScored: match.awayTeam,
            match,
            homeScore,
            awayScore,
            prevHomeScore: snapshot.homeScore,
            prevAwayScore: snapshot.awayScore,
            minute,
            eventDetail: latestEvent,
            headline: `⚽ GOAL! ${match.homeTeam} ${homeScore} - [${awayScore}] ${match.awayTeam}`,
            signature: goalSignature,
          });
          snapshot.sentAlerts.push(goalSignature);
        }
      }

      // Check for Half-Time Transition
      if (status === 'HT' && snapshot.status !== 'HT') {
        const htSignature = `STATUS_${matchId}_HT`;
        if (!snapshot.sentAlerts.includes(htSignature)) {
          alerts.push({
            type: 'HALF_TIME',
            match,
            homeScore,
            awayScore,
            headline: `⏸️ HALF-TIME: ${match.homeTeam} ${homeScore} - ${awayScore} ${match.awayTeam}`,
            signature: htSignature,
          });
          snapshot.sentAlerts.push(htSignature);
        }
      }

      // Check for Full-Time / Match Finished Transition
      if (status === 'FT' && snapshot.status !== 'FT') {
        const ftSignature = `STATUS_${matchId}_FT`;
        if (!snapshot.sentAlerts.includes(ftSignature)) {
          alerts.push({
            type: 'FULL_TIME',
            match,
            homeScore,
            awayScore,
            headline: `🏁 FULL-TIME: ${match.homeTeam} ${homeScore} - ${awayScore} ${match.awayTeam}`,
            signature: ftSignature,
          });
          snapshot.sentAlerts.push(ftSignature);
          // Set expiry 24 hours from now to auto-clean finished match record from MongoDB
          snapshot.expiresAt = new Date(Date.now() + 86400000);
        }
      }

      // Update snapshot in MongoDB Atlas
      snapshot.homeScore = homeScore;
      snapshot.awayScore = awayScore;
      snapshot.status = status;
      snapshot.minute = minute;
      snapshot.events = events;
      snapshot.lastPolledAt = new Date();
      await snapshot.save();

      return alerts;
    } catch (err) {
      console.warn(`⚠️ [Football Poller] Error processing state for match ${matchId}:`, err.message);
      return [];
    }
  }

  /**
   * Dispatch a formatted Telegram alert to all subscribed users
   */
  async dispatchTelegramAlert(alert) {
    let botInstance = null;
    try {
      // Lazy-load getBot to avoid circular dependency
      const botModule = require('../bot');
      botInstance = botModule.getBot ? botModule.getBot() : null;
    } catch (e) {
      console.warn('⚠️ [Football Poller] Failed to require bot module:', e.message);
    }

    if (!botInstance || !botInstance.telegram) {
      console.warn('⚠️ [Football Poller] Telegraf bot instance is not initialized yet. Skipping Telegram delivery.');
      return 0;
    }

    const match = alert.match;
    const leagueKey = match.leagueKey || 'all';
    const leagueFlag = match.leagueFlag || '⚽';
    const leagueName = match.leagueShortName || match.leagueName || 'Football Match';

    // 1. Fetch eligible subscribed users from MongoDB Atlas
    let subscribers = [];
    try {
      subscribers = await User.find({
        isBlocked: { $ne: true },
        footballAlertsEnabled: { $ne: false },
      }).select('telegramId language subscribedLeagues');
    } catch (dbErr) {
      console.warn('⚠️ [Football Poller] Database query for subscribers failed:', dbErr.message);
    }

    // Include Admin Telegram ID if configured and not already in subscribers
    const targetChatIds = new Set();
    subscribers.forEach((user) => {
      // If user specified subscribed leagues, verify match league is included
      if (!Array.isArray(user.subscribedLeagues) || user.subscribedLeagues.length === 0 || user.subscribedLeagues.includes(leagueKey)) {
        if (user.telegramId) targetChatIds.add(String(user.telegramId));
      }
    });

    if (config.auth.adminTelegramId) {
      targetChatIds.add(String(config.auth.adminTelegramId));
    }

    if (targetChatIds.size === 0) {
      console.log('ℹ️  [Football Poller] No active subscribers found for alert dispatch.');
      return 0;
    }

    // 2. Format Beautiful Telegram Notification Message
    const textLines = [];
    if (alert.type === 'GOAL') {
      textLines.push('🚨 *GOAL ALERT!* ⚽');
      textLines.push('━━━━━━━━━━━━━━━━━━━━━━━━━');
      textLines.push(`${leagueFlag} *${leagueName}* • \`${match.minute || 'LIVE'}\``);
      textLines.push('');
      textLines.push(`*${match.homeTeam}* *${alert.homeScore}* - *${alert.awayScore}* *${match.awayTeam}*`);
      if (alert.eventDetail) {
        textLines.push(`⚡ ${alert.eventDetail}`);
      }
      textLines.push('');
      textLines.push(`⚽ Goal for *${alert.teamScored}*!`);
    } else if (alert.type === 'HALF_TIME') {
      textLines.push('⏸️ *HALF-TIME UPDATE*');
      textLines.push('━━━━━━━━━━━━━━━━━━━━━━━━━');
      textLines.push(`${leagueFlag} *${leagueName}*`);
      textLines.push('');
      textLines.push(`*${match.homeTeam}* *${alert.homeScore}* - *${alert.awayScore}* *${match.awayTeam}*`);
      textLines.push('⏱️ Half-time interval reached');
    } else if (alert.type === 'FULL_TIME') {
      textLines.push('🏁 *FULL-TIME RESULT*');
      textLines.push('━━━━━━━━━━━━━━━━━━━━━━━━━');
      textLines.push(`${leagueFlag} *${leagueName}*`);
      textLines.push('');
      textLines.push(`*${match.homeTeam}* *${alert.homeScore}* - *${alert.awayScore}* *${match.awayTeam}*`);
      textLines.push('🏆 Match concluded');
    } else {
      textLines.push('⚽ *MATCH UPDATE*');
      textLines.push('━━━━━━━━━━━━━━━━━━━━━━━━━');
      textLines.push(`${alert.headline}`);
    }

    textLines.push('━━━━━━━━━━━━━━━━━━━━━━━━━');
    textLines.push('🕒 _Kickoff times in ET (USA Eastern Time) • EAT secondary_');

    const messageText = textLines.join('\n');

    const inlineKeyboard = {
      reply_markup: {
        inline_keyboard: [
          [
            { text: '🔴 Live Matches', callback_data: `fb_live_${leagueKey}` },
            { text: '📊 Standings', callback_data: `fb_table_${leagueKey}` },
          ],
          [{ text: '🔔 Manage Alerts', callback_data: 'fb_alerts_menu' }],
        ],
      },
    };

    // 3. Dispatch to all recipients safely using Promise.allSettled
    let successfulDeliveries = 0;
    const sendPromises = Array.from(targetChatIds).map(async (chatId) => {
      try {
        await botInstance.telegram.sendMessage(chatId, messageText, {
          parse_mode: 'Markdown',
          ...inlineKeyboard,
        });
        successfulDeliveries++;
      } catch (sendErr) {
        // If user blocked the bot (HTTP 403), auto-disable alerts for that user
        if (sendErr.message && (sendErr.message.includes('403') || sendErr.message.includes('blocked'))) {
          try {
            await User.updateOne({ telegramId: chatId }, { footballAlertsEnabled: false });
            console.log(`ℹ️  [Football Poller] Disabled alerts for user ${chatId} (bot was blocked).`);
          } catch (e) {}
        } else {
          console.warn(`⚠️ [Football Poller] Could not deliver alert to chat ${chatId}:`, sendErr.message);
        }
      }
    });

    await Promise.allSettled(sendPromises);
    return successfulDeliveries;
  }

  /**
   * User helper: Toggle alert subscription for a given Telegram chat ID
   */
  async toggleAlertsForUser(telegramId) {
    if (!telegramId) return { enabled: false, user: null };

    const user = await User.findOne({ telegramId: String(telegramId) });
    if (!user) {
      return { enabled: true, user: null };
    }

    user.footballAlertsEnabled = !user.footballAlertsEnabled;
    await user.save();

    return {
      enabled: user.footballAlertsEnabled,
      user,
    };
  }

  /**
   * Diagnostic helper: Get current poller status
   */
  getStatus() {
    return {
      active: Boolean(this.cronTask || this.intervalId),
      isPolling: this.isPolling,
      apiAvailable: footballService.isApiAvailable(),
      pollCount: this.pollCount,
      lastPollTime: this.lastPollTime,
      lastPollResult: this.lastPollResult,
      cronSchedule: config.football?.pollCron || '*/2 * * * *',
    };
  }
}

const footballAlertService = new FootballAlertService();
module.exports = footballAlertService;
