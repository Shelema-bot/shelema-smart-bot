import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  Trophy,
  RefreshCw,
  Radio,
  Calendar,
  Award,
  Activity,
  Clock,
  CheckCircle2,
  AlertCircle,
  Zap,
  Globe,
  Shield,
} from 'lucide-react';

const FootballCenter = () => {
  const [leagues, setLeagues] = useState([
    { key: 'epl', name: 'English Premier League', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', seasonLabel: '2026/27' },
    { key: 'ucl', name: 'UEFA Champions League', flag: '🇪🇺', seasonLabel: '2026/27' },
    { key: 'ethiopia', name: 'Ethiopian Premier League', flag: '🇪🇹', seasonLabel: '2026/27' },
  ]);
  const [selectedLeague, setSelectedLeague] = useState('epl');
  const [activeSubTab, setActiveSubTab] = useState('live'); // 'live' | 'standings' | 'matches' | 'scorers'
  const [liveMatches, setLiveMatches] = useState([]);
  const [standings, setStandings] = useState([]);
  const [matches, setMatches] = useState([]);
  const [topScorers, setTopScorers] = useState([]);
  const [pollerStatus, setPollerStatus] = useState(null);
  const [meta, setMeta] = useState({ source: 'cache', timezone: 'America/New_York (ET)', lastUpdated: null });
  const [loading, setLoading] = useState(true);
  const [triggeringPoll, setTriggeringPoll] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadLeaguesAndPoller = async () => {
    try {
      const [leaguesRes, pollerRes] = await Promise.all([
        api.get('/football/leagues'),
        api.get('/football/poller/status'),
      ]);
      if (Array.isArray(leaguesRes.data?.data) && leaguesRes.data.data.length > 0) {
        setLeagues(leaguesRes.data.data);
      }
      if (pollerRes.data?.data) {
        setPollerStatus(pollerRes.data.data);
      }
    } catch (err) {
      console.error('Failed loading football metadata:', err);
    }
  };

  const loadLeagueData = async (leagueKey) => {
    setLoading(true);
    try {
      const [liveRes, standingsRes, matchesRes, scorersRes] = await Promise.all([
        api.get('/football/live'),
        api.get(`/football/standings/${leagueKey}`),
        api.get(`/football/matches/${leagueKey}`),
        api.get(`/football/topscorers/${leagueKey}`),
      ]);

      setLiveMatches(liveRes.data?.data || []);
      setStandings(standingsRes.data?.data || []);
      setMatches(matchesRes.data?.data || []);
      setTopScorers(scorersRes.data?.data || []);
      setMeta({
        source: matchesRes.data?.source || standingsRes.data?.source || 'cache',
        timezone: matchesRes.data?.timezone || liveRes.data?.timezone || 'America/New_York (ET)',
        lastUpdated: matchesRes.data?.lastUpdated || new Date().toISOString(),
      });
    } catch (err) {
      console.error('Failed loading football data:', err);
      showToast('Failed to refresh football data.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaguesAndPoller();
  }, []);

  useEffect(() => {
    loadLeagueData(selectedLeague);
  }, [selectedLeague]);

  const handleManualPoll = async () => {
    setTriggeringPoll(true);
    try {
      const res = await api.post('/football/poller/trigger');
      showToast('Live match polling cycle executed successfully!');
      await Promise.all([loadLeaguesAndPoller(), loadLeagueData(selectedLeague)]);
      if (res.data?.data?.activeMatchesCount !== undefined) {
        setPollerStatus((prev) => ({ ...(prev || {}), lastPollResult: res.data.data }));
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Poller trigger failed.', 'error');
    } finally {
      setTriggeringPoll(false);
    }
  };

  const activeLeagueInfo = leagues.find((l) => l.key === selectedLeague) || leagues[0];

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-xl border shadow-xl flex items-center gap-3 ${
            toast.type === 'error'
              ? 'bg-rose-950/95 border-rose-700 text-rose-200'
              : 'bg-emerald-950/95 border-emerald-700 text-emerald-200'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-rose-400" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          )}
          <span className="text-sm font-medium">{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 p-6 rounded-2xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-md">
              Module 6
            </span>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Trophy className="w-7 h-7 text-amber-400" />
              Football Center — 2026/27 Season
            </h1>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Live scores, standings, fixtures, top scorers, and automated Telegram match alert polling.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => loadLeagueData(selectedLeague)}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-2 transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-400' : ''}`} />
            Refresh Feed
          </button>

          <button
            onClick={handleManualPoll}
            disabled={triggeringPoll}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-500 hover:from-amber-500 hover:to-orange-400 text-white text-xs font-semibold shadow-lg shadow-amber-600/20 flex items-center gap-2 transition-all disabled:opacity-60"
          >
            <Zap className={`w-4 h-4 ${triggeringPoll ? 'animate-pulse' : ''}`} />
            {triggeringPoll ? 'Polling...' : 'Trigger Alert Poller'}
          </button>
        </div>
      </div>

      {/* Diagnostic Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">Live Matches Now</div>
            <div className="text-2xl font-bold text-emerald-400 mt-1">{liveMatches.length}</div>
          </div>
          <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
            <Radio className="w-5 h-5 text-emerald-400" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">Background Poller</div>
            <div className="text-sm font-bold text-white mt-1">
              {pollerStatus?.active ? 'Active (Every 2m)' : 'Standby'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Cycles: {pollerStatus?.pollCount ?? 0}
            </div>
          </div>
          <div className="p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
            <Activity className="w-5 h-5 text-indigo-400" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">Data Source</div>
            <div className="text-sm font-bold text-amber-300 mt-1 uppercase">{meta.source}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">MongoDB + Memory L1 Cache</div>
          </div>
          <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20">
            <Globe className="w-5 h-5 text-amber-400" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">Broadcast Timezone</div>
            <div className="text-xs font-bold text-sky-300 mt-1 truncate max-w-[170px]">
              {meta.timezone}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {meta.lastUpdated ? new Date(meta.lastUpdated).toLocaleTimeString() : 'Live'}
            </div>
          </div>
          <div className="p-3 bg-sky-500/10 rounded-xl border border-sky-500/20">
            <Clock className="w-5 h-5 text-sky-400" />
          </div>
        </div>
      </div>

      {/* League Selector + View Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-900/40 p-3 rounded-xl border border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          {leagues.map((league) => (
            <button
              key={league.key}
              onClick={() => setSelectedLeague(league.key)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                selectedLeague === league.key
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'bg-slate-950/70 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <span>{league.flag || '⚽'}</span>
              <span>{league.name}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs overflow-x-auto">
          {[
            { id: 'live', label: '🔴 Live Ticker', count: liveMatches.length },
            { id: 'standings', label: '📊 Standings', count: standings.length },
            { id: 'matches', label: '📅 Fixtures & Results', count: matches.length },
            { id: 'scorers', label: '🥇 Top Scorers', count: topScorers.length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-all ${
                activeSubTab === tab.id
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3 bg-slate-900/20 rounded-2xl border border-slate-800">
          <RefreshCw className="w-8 h-8 animate-spin text-amber-400" />
          <span className="text-sm">Synchronizing {activeLeagueInfo?.name} data...</span>
        </div>
      ) : (
        <>
          {/* 1. Live Matches Ticker */}
          {activeSubTab === 'live' && (
            <div className="space-y-4">
              {liveMatches.length === 0 ? (
                <div className="py-14 text-center bg-slate-900/30 border border-dashed border-slate-800 rounded-2xl">
                  <Radio className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                  <h3 className="text-base font-semibold text-slate-300">No Live Matches in Progress</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    Switch to Standings or Fixtures & Results to inspect the 2026/27 table and recent matchdays.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {liveMatches.map((m, idx) => (
                    <div
                      key={m.id || idx}
                      className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 hover:border-amber-500/40 transition-all"
                    >
                      <div className="flex items-center justify-between text-xs mb-3">
                        <span className="text-indigo-300 font-semibold">{m.leagueName || 'Matchday'}</span>
                        <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 font-mono text-[11px] flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
                          {m.minute || m.status || 'LIVE'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-4 py-2">
                        <div className="flex-1 text-right font-bold text-white text-sm sm:text-base truncate">
                          {m.homeTeam}
                        </div>
                        <div className="px-4 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-lg font-extrabold text-amber-400 font-mono shrink-0">
                          {m.homeScore ?? 0} - {m.awayScore ?? 0}
                        </div>
                        <div className="flex-1 text-left font-bold text-white text-sm sm:text-base truncate">
                          {m.awayTeam}
                        </div>
                      </div>

                      {Array.isArray(m.events) && m.events.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap gap-2">
                          {m.events.map((ev, i) => (
                            <span
                              key={i}
                              className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300"
                            >
                              {ev}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 2. League Standings Table */}
          {activeSubTab === 'standings' && (
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <Shield className="w-4 h-4 text-amber-400" />
                  {activeLeagueInfo?.name} — League Standings
                </h3>
                <span className="text-xs text-slate-400">{standings.length} Clubs</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-950/70 uppercase font-mono text-[10px] text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="px-4 py-3">#</th>
                      <th className="px-4 py-3">Club</th>
                      <th className="px-3 py-3 text-center">P</th>
                      <th className="px-3 py-3 text-center">W</th>
                      <th className="px-3 py-3 text-center">D</th>
                      <th className="px-3 py-3 text-center">L</th>
                      <th className="px-3 py-3 text-center">GD</th>
                      <th className="px-4 py-3 text-center">Pts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {standings.map((row, i) => (
                      <tr key={i} className="hover:bg-slate-800/40 transition-colors">
                        <td className="px-4 py-3 font-mono font-bold">
                          <span
                            className={`inline-flex w-6 h-6 items-center justify-center rounded-md text-[11px] ${
                              row.rank <= 4
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : 'text-slate-400'
                            }`}
                          >
                            {row.rank}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-semibold text-white">{row.team}</td>
                        <td className="px-3 py-3 text-center">{row.played}</td>
                        <td className="px-3 py-3 text-center text-emerald-400">{row.won}</td>
                        <td className="px-3 py-3 text-center text-slate-400">{row.draw}</td>
                        <td className="px-3 py-3 text-center text-rose-400">{row.lost}</td>
                        <td className="px-3 py-3 text-center font-mono">
                          {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                        </td>
                        <td className="px-4 py-3 text-center font-bold text-amber-300 text-sm">
                          {row.points}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. Fixtures & Results */}
          {activeSubTab === 'matches' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {matches.map((m, i) => (
                <div
                  key={m.id || i}
                  className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                      {m.round || 'Matchday'}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                      {m.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-1">
                    <div className="flex-1 text-right font-semibold text-white text-sm truncate">
                      {m.homeTeam}
                    </div>
                    <div className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 font-mono font-bold text-indigo-300 text-sm">
                      {m.homeScore !== null && m.homeScore !== undefined
                        ? `${m.homeScore} - ${m.awayScore}`
                        : 'vs'}
                    </div>
                    <div className="flex-1 text-left font-semibold text-white text-sm truncate">
                      {m.awayTeam}
                    </div>
                  </div>
                  {m.matchTime && (
                    <div className="text-[11px] text-slate-500 text-center">{m.matchTime}</div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* 4. Top Scorers */}
          {activeSubTab === 'scorers' && (
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" />
                  {activeLeagueInfo?.name} — Top Goalscorers
                </h3>
              </div>
              <div className="divide-y divide-slate-800/60">
                {topScorers.map((p, i) => (
                  <div key={i} className="px-5 py-3.5 flex items-center justify-between hover:bg-slate-800/30">
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/20 font-bold text-xs flex items-center justify-center">
                        {p.rank || i + 1}
                      </span>
                      <div>
                        <div className="font-semibold text-white text-sm">{p.player}</div>
                        <div className="text-xs text-slate-400">{p.team}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <div className="text-center">
                        <div className="font-bold text-emerald-400 text-base">{p.goals}</div>
                        <div className="text-[10px] text-slate-500 uppercase">Goals</div>
                      </div>
                      <div className="text-center">
                        <div className="font-bold text-sky-400 text-base">{p.assists ?? 0}</div>
                        <div className="text-[10px] text-slate-500 uppercase">Assists</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default FootballCenter;
