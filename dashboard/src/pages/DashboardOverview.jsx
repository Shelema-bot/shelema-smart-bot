import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Database,
  Sparkles,
  Trophy,
  Clock,
  Globe,
  ExternalLink,
  Users,
  GraduationCap,
  FileSpreadsheet,
  MessageSquare,
  Radio,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';

const DashboardOverview = ({ health, userStats, adminStats, onNavigate }) => {
  const { t } = useAuth();

  const isDbConnected = health?.database?.status === 'connected';
  const totalLangUsers = Math.max(
    (userStats?.om || 0) + (userStats?.am || 0) + (userStats?.en || 0),
    1
  );
  const omPct = Math.round(((userStats?.om || 0) / totalLangUsers) * 100);
  const amPct = Math.round(((userStats?.am || 0) / totalLangUsers) * 100);
  const enPct = Math.round(((userStats?.en || 0) / totalLangUsers) * 100);

  const socialProfiles = [
    {
      name: 'Portfolio Website',
      url: 'https://shelema-bot.github.io/portfolio/',
      badge: 'Portfolio',
    },
    {
      name: 'GitHub Repository',
      url: 'https://github.com/Shelema-bot',
      badge: 'GitHub',
    },
    {
      name: 'Telegram Channel',
      url: 'https://t.me/ijoolleeortodoksii',
      badge: 'Telegram',
    },
  ];

  const moduleShortcuts = [
    {
      tab: 'education',
      title: 'CS Education Center',
      desc: `${adminStats?.education?.courses ?? 0} courses • ${adminStats?.education?.resources ?? 0} resources`,
      icon: GraduationCap,
      color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    },
    {
      tab: 'messages',
      title: 'Direct Support Desk',
      desc: `${adminStats?.support?.openTickets ?? 0} open tickets`,
      icon: MessageSquare,
      color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    },
    {
      tab: 'channels',
      title: 'Channel Broadcaster',
      desc: 'Compose & publish Telegram announcements',
      icon: Radio,
      color: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
    },
    {
      tab: 'forms',
      title: 'Dynamic Form Builder',
      desc: `${adminStats?.forms?.total ?? 0} forms • ${adminStats?.forms?.submissions ?? 0} responses`,
      icon: FileSpreadsheet,
      color: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    },
    {
      tab: 'ai',
      title: 'AI Assistant Studio',
      desc: 'Multilingual Gemini content & tutor',
      icon: Sparkles,
      color: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
    },
    {
      tab: 'football',
      title: 'Football Center 2026/27',
      desc: 'EPL, UCL & Ethiopian PL live ticker',
      icon: Trophy,
      color: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-900/50 via-slate-900 to-slate-900 border border-indigo-500/20 p-6">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-medium mb-3">
            <Sparkles className="h-3.5 w-3.5" />
            Enterprise Command Center v2.0
          </div>
          <h2 className="text-2xl font-bold text-white mb-1">
            Welcome to Shelema Smart Bot Portal
          </h2>
          <p className="text-sm text-slate-300">
            Multilingual AI Telegram Bot administration with MongoDB Atlas synchronization,
            Ethiopian University CS Education Center, Channel Broadcasting, and 2026/27 Football Analytics.
          </p>
        </div>
      </div>

      {/* Top System & KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Database & Users Card */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-400">{t('database')}</span>
            <div
              className={`p-2 rounded-xl ${
                isDbConnected ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
              }`}
            >
              <Database className="h-4 w-4" />
            </div>
          </div>
          <div className="text-lg font-bold text-white flex items-center gap-2">
            {isDbConnected ? 'Atlas Active' : 'Connecting...'}
            {isDbConnected ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            ) : (
              <AlertCircle className="h-4 w-4 text-rose-400" />
            )}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {adminStats?.users?.total ?? totalLangUsers} registered users ({adminStats?.users?.admins ?? 1} admins)
          </div>
        </div>

        {/* AI Provider Card */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-400">{t('aiProvider')}</span>
            <div className="p-2 rounded-xl bg-violet-500/10 text-violet-400">
              <Sparkles className="h-4 w-4" />
            </div>
          </div>
          <div className="text-lg font-bold text-white">Google Gemini</div>
          <div className="text-xs text-emerald-400 mt-1 flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3" />
            {health?.modules?.aiAssistant?.geminiConfigured
              ? 'Gemini 3.5 Flash Ready'
              : 'Configure API Key'}
          </div>
        </div>

        {/* Education & Forms Card */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-400">CS Education & Forms</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="text-lg font-bold text-white">
            {adminStats?.education?.courses ?? 0} Courses • {adminStats?.forms?.total ?? 0} Forms
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {adminStats?.education?.universities ?? 7} Universities • {adminStats?.forms?.submissions ?? 0} Responses
          </div>
        </div>

        {/* Time & Server Card */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-400">Server Time & Uptime</span>
            <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="text-sm font-bold text-white truncate">
            {health?.displayTimezone || 'America/New_York'}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Uptime: {Math.floor((health?.uptimeSeconds || 0) / 60)} mins • v{health?.version || '1.0.0'}
          </div>
        </div>
      </div>

      {/* Quick Module Navigation Grid */}
      <div>
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
          Quick Module Launch
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {moduleShortcuts.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.tab}
                type="button"
                onClick={() => onNavigate && onNavigate(m.tab)}
                className="text-left p-4 rounded-2xl bg-slate-900/70 hover:bg-slate-900 border border-slate-800 hover:border-indigo-500/40 transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl border ${m.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors">
                      {m.title}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">{m.desc}</div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-600 group-hover:text-indigo-400 transition-colors" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Language Distribution & Social Reference */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Language Distribution */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
          <h3 className="font-semibold text-white text-base mb-1 flex items-center gap-2">
            <Globe className="h-4 w-4 text-indigo-400" />
            {t('languagesDistribution')}
          </h3>
          <p className="text-xs text-slate-400 mb-5">
            Live subscriber language preferences stored in MongoDB Atlas.
          </p>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-200">🌳 {t('afaanOromo')} (<code>om</code>)</span>
                <span className="text-slate-400">{userStats?.om || 0} users ({omPct}%)</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(omPct, userStats?.om ? 4 : 0)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-200">🇪🇹 {t('amharic')} (<code>am</code>)</span>
                <span className="text-slate-400">{userStats?.am || 0} users ({amPct}%)</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-amber-500 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(amPct, userStats?.am ? 4 : 0)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-200">🇬🇧 {t('english')} (<code>en</code>)</span>
                <span className="text-slate-400">{userStats?.en || 0} users ({enPct}%)</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-indigo-500 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(enPct, userStats?.en ? 4 : 0)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Social Media Reference (Module 8) */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-semibold text-white text-base flex items-center gap-2">
              <ExternalLink className="h-4 w-4 text-sky-400" />
              {t('socialMedia')} (Module 8)
            </h3>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('social')}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
            >
              Manage Links →
            </button>
          </div>
          <p className="text-xs text-slate-400 mb-4">
            Official linked portfolio and community channels.
          </p>

          <div className="space-y-3">
            {socialProfiles.map((item, idx) => (
              <a
                key={idx}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between p-3 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/50 hover:border-slate-600 transition-all group"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-200 group-hover:text-indigo-400 transition-colors">
                    {item.name}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate max-w-[280px]">
                    {item.url}
                  </div>
                </div>
                <ExternalLink className="h-4 w-4 text-slate-500 group-hover:text-slate-300" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardOverview;
