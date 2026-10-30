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
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

const DashboardOverview = ({ health, userStats }) => {
  const { t } = useAuth();

  const isDbConnected = health?.database?.status === 'connected';

  const socialProfiles = [
    {
      name: 'Portfolio Website',
      url: 'https://shelema-bot.github.io/portfolio/',
      badge: 'Portfolio',
      color: 'from-emerald-500 to-teal-600',
    },
    {
      name: 'GitHub Repository',
      url: 'https://github.com/Shelema-bot',
      badge: 'GitHub',
      color: 'from-slate-700 to-slate-900',
    },
    {
      name: 'Telegram Channel',
      url: 'https://t.me/ijoolleeortodoksii',
      badge: 'Telegram',
      color: 'from-sky-500 to-blue-600',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-900/50 via-slate-900 to-slate-900 border border-indigo-500/20 p-6">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-medium mb-3">
            <Sparkles className="h-3.5 w-3.5" />
            Phase 2: Authentication & Core Architecture
          </div>
          <h2 className="text-2xl font-bold text-white mb-1">
            Welcome to Shelema Smart Bot Portal
          </h2>
          <p className="text-sm text-slate-300">
            Multilingual AI Telegram Bot administration with real-time MongoDB Atlas synchronization,
            Google Gemini integration, and football live statistics.
          </p>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Database Card */}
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
            {isDbConnected ? 'Atlas Active' : 'Offline'}
            {isDbConnected ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            ) : (
              <AlertCircle className="h-4 w-4 text-rose-400" />
            )}
          </div>
          <div className="text-xs text-slate-500 mt-1">Database: shelema_smart_bot</div>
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
            <CheckCircle2 className="h-3 w-3" /> API Key Ready (Flash 1.5)
          </div>
        </div>

        {/* Football Center Card */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-400">{t('footballCenter')}</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <Trophy className="h-4 w-4" />
            </div>
          </div>
          <div className="text-lg font-bold text-white">EPL & Champions League</div>
          <div className="text-xs text-slate-400 mt-1">Timezone: Africa/Addis_Ababa</div>
        </div>

        {/* Time & Server Card */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-400">{t('addisAbabaTime')}</span>
            <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="text-sm font-bold text-white truncate">
            {health?.localTimeAddisAbaba?.split(' at ')[1] || 'GMT+3'}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Uptime: {Math.floor((health?.uptimeSeconds || 0) / 60)} mins
          </div>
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
            Supported languages across Telegram Bot and Dashboard.
          </p>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-200">🌳 {t('afaanOromo')} (`om`)</span>
                <span className="text-slate-400">{userStats?.om || 0} users</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2">
                <div className="bg-emerald-500 h-2 rounded-full w-1/3" />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-200">🇪🇹 {t('amharic')} (`am`)</span>
                <span className="text-slate-400">{userStats?.am || 0} users</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2">
                <div className="bg-amber-500 h-2 rounded-full w-1/3" />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-200">🇬🇧 {t('english')} (`en`)</span>
                <span className="text-slate-400">{userStats?.en || 1} users</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2">
                <div className="bg-indigo-500 h-2 rounded-full w-1/3" />
              </div>
            </div>
          </div>
        </div>

        {/* Social Media Reference (Module 8) */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
          <h3 className="font-semibold text-white text-base mb-1 flex items-center gap-2">
            <ExternalLink className="h-4 w-4 text-sky-400" />
            {t('socialMedia')} (Module 8)
          </h3>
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
