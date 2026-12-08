import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  Settings,
  Save,
  RefreshCw,
  Webhook,
  Globe,
  Cpu,
  Trophy,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

const SystemSettings = () => {
  const [settings, setSettings] = useState({
    defaultLanguage: 'en',
    aiProvider: 'gemini',
    footballTimezone: 'America/New_York',
    footballCacheTtlSeconds: 300,
    footballPollerEnabled: true,
    maintenanceMode: false,
  });
  const [runtime, setRuntime] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncingWebhook, setSyncingWebhook] = useState(false);
  const [webhookInput, setWebhookInput] = useState('');
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/settings');
      if (res.data?.settings) {
        setSettings((prev) => ({ ...prev, ...res.data.settings }));
      }
      if (res.data?.runtime) {
        setRuntime(res.data.runtime);
        setWebhookInput(res.data.runtime.webhookUrl || '');
      }
    } catch (err) {
      showToast('Failed to load system configuration.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/admin/settings', settings);
      if (res.data?.settings) {
        setSettings((prev) => ({ ...prev, ...res.data.settings }));
      }
      showToast('System configuration saved to MongoDB Atlas!');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncWebhook = async () => {
    setSyncingWebhook(true);
    try {
      const res = await api.post('/bot/sync-webhook', {
        webhookUrl: webhookInput.trim() || undefined,
      });
      if (res.data?.success) {
        showToast('Telegram webhook synchronized!');
      } else {
        showToast(res.data?.message || 'Webhook sync returned warning.', 'error');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Webhook synchronization failed.', 'error');
    } finally {
      setSyncingWebhook(false);
    }
  };

  return (
    <div className="space-y-6">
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
            <span className="px-2 py-0.5 text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-md">
              Admin
            </span>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Settings className="w-7 h-7 text-indigo-400" />
              System Configuration & Preferences
            </h1>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Manage global bot defaults, AI engine selection, football cache parameters, and Telegram webhook diagnostics.
          </p>
        </div>

        <button
          onClick={fetchSettings}
          className="px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-2 self-start md:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
          Refresh Status
        </button>
      </div>

      {/* Runtime Diagnostics Strip */}
      {runtime && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800">
            <div className="text-xs text-slate-400">Environment & Bot Mode</div>
            <div className="text-sm font-bold text-white mt-1 uppercase">
              {runtime.environment} • {runtime.connectionMode}
            </div>
            <div className="text-[11px] text-emerald-400 mt-1">
              Token: {runtime.botTokenConfigured ? 'Configured' : 'Missing'}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800">
            <div className="text-xs text-slate-400">Active AI Model</div>
            <div className="text-sm font-bold text-violet-300 mt-1">{runtime.geminiModel}</div>
            <div className="text-[11px] text-slate-500 mt-1">
              Gemini: {runtime.geminiConfigured ? 'Ready' : 'Unconfigured'} • OpenAI:{' '}
              {runtime.openaiConfigured ? 'Ready' : 'Fallback Standby'}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800">
            <div className="text-xs text-slate-400">Football Data Engine</div>
            <div className="text-sm font-bold text-amber-300 mt-1">
              {runtime.footballProvider} ({runtime.footballSeason}/27)
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              API Key: {runtime.footballApiConfigured ? 'Configured' : 'Curated Fallback'}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800">
            <div className="text-xs text-slate-400">Security & RBAC</div>
            <div className="text-sm font-bold text-emerald-300 mt-1 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> JWT + Auth Gate Active
            </div>
            <div className="text-[11px] text-slate-500 mt-1">Roles: user, moderator, admin</div>
          </div>
        </div>
      )}

      {/* Configuration Form */}
      <form
        onSubmit={handleSave}
        className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-indigo-400" />
              Default Bot Language
            </label>
            <select
              value={settings.defaultLanguage}
              onChange={(e) => setSettings({ ...settings, defaultLanguage: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="en">🇬🇧 English (en)</option>
              <option value="om">🌳 Afaan Oromo (om)</option>
              <option value="am">🇪🇹 Amharic (am)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-violet-400" />
              Primary AI Provider
            </label>
            <select
              value={settings.aiProvider}
              onChange={(e) => setSettings({ ...settings, aiProvider: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="gemini">Google Gemini (Recommended)</option>
              <option value="openai">OpenAI GPT</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              Football Display Timezone
            </label>
            <select
              value={settings.footballTimezone}
              onChange={(e) => setSettings({ ...settings, footballTimezone: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="America/New_York">America/New_York (USA Eastern Time)</option>
              <option value="Africa/Addis_Ababa">Africa/Addis_Ababa (East Africa Time)</option>
              <option value="UTC">UTC (Universal Coordinated Time)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">
              Football Cache TTL (Seconds)
            </label>
            <input
              type="number"
              min={30}
              max={86400}
              value={settings.footballCacheTtlSeconds}
              onChange={(e) =>
                setSettings({ ...settings, footballCacheTtlSeconds: Number(e.target.value) })
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Toggle switches */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-800">
          <label className="flex items-center justify-between p-4 rounded-xl bg-slate-950/60 border border-slate-800 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-white">Football Live Alert Poller</div>
              <div className="text-[11px] text-slate-400">
                Periodically scan live EPL, UCL, and Ethiopian PL matches for goal alerts.
              </div>
            </div>
            <input
              type="checkbox"
              checked={Boolean(settings.footballPollerEnabled)}
              onChange={(e) => setSettings({ ...settings, footballPollerEnabled: e.target.checked })}
              className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-indigo-600"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl bg-slate-950/60 border border-slate-800 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-white">Maintenance Mode Flag</div>
              <div className="text-[11px] text-slate-400">
                Indicate scheduled maintenance state on system status checks.
              </div>
            </div>
            <input
              type="checkbox"
              checked={Boolean(settings.maintenanceMode)}
              onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
              className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-rose-600"
            />
          </label>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-800">
          <button
            type="submit"
            disabled={saving || loading}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/25 flex items-center gap-2 disabled:opacity-60"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save System Configuration</span>
          </button>
        </div>
      </form>

      {/* Telegram Webhook Management */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Webhook className="w-5 h-5 text-sky-400" />
          <h2 className="text-base font-bold text-white">Telegram Webhook Synchronization</h2>
        </div>
        <p className="text-xs text-slate-400">
          Re-register or update the Telegram Bot webhook endpoint on Render or your production host.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="url"
            value={webhookInput}
            onChange={(e) => setWebhookInput(e.target.value)}
            placeholder="https://shelema-smart-bot.onrender.com/telegram-webhook"
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
          />
          <button
            type="button"
            onClick={handleSyncWebhook}
            disabled={syncingWebhook}
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${syncingWebhook ? 'animate-spin' : ''}`} />
            <span>{syncingWebhook ? 'Syncing...' : 'Sync Webhook'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default SystemSettings;
