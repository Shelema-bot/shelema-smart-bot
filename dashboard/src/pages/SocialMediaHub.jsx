import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  Share2,
  ExternalLink,
  Copy,
  Check,
  Save,
  RefreshCw,
  Globe,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

const LINK_FIELDS = [
  { key: 'portfolioUrl', label: 'Portfolio Website', icon: '🌐', placeholder: 'https://shelema-bot.github.io/portfolio/' },
  { key: 'githubUrl', label: 'GitHub Profile', icon: '💻', placeholder: 'https://github.com/Shelema-bot' },
  { key: 'botRepoUrl', label: 'Bot Source Repository', icon: '📦', placeholder: 'https://github.com/Shelema-bot/shelema-smart-bot' },
  { key: 'telegramChannelUrl', label: 'Official Telegram Channel', icon: '📢', placeholder: 'https://t.me/ijoolleeortodoksii' },
  { key: 'communityUrl', label: 'Campus Community Group', icon: '👥', placeholder: 'https://t.me/onlineharamay' },
  { key: 'csExitExamUrl', label: 'CS Exit Exam Channel', icon: '📚', placeholder: 'https://t.me/Ethiopian_CS_Exit_Exam' },
  { key: 'linkedinUrl', label: 'LinkedIn Profile', icon: '💼', placeholder: 'https://linkedin.com/in/...' },
  { key: 'youtubeUrl', label: 'YouTube Channel', icon: '▶️', placeholder: 'https://youtube.com/@...' },
  { key: 'tiktokUrl', label: 'TikTok Profile', icon: '🎵', placeholder: 'https://tiktok.com/@...' },
  { key: 'facebookUrl', label: 'Facebook Page', icon: '📘', placeholder: 'https://facebook.com/...' },
];

const SocialMediaHub = () => {
  const [socialLinks, setSocialLinks] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/settings');
      setSocialLinks(res.data?.settings?.socialLinks || {});
    } catch (err) {
      showToast('Failed to load social links.', 'error');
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
      const res = await api.put('/admin/settings', { socialLinks });
      setSocialLinks(res.data?.settings?.socialLinks || socialLinks);
      showToast('Social links updated and synced with Telegram Bot (/channels)!');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save social links.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = (key, value) => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const activeLinks = LINK_FIELDS.filter((f) => Boolean(socialLinks[f.key]?.trim()));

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
            <span className="px-2 py-0.5 text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-md">
              Module 8
            </span>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Share2 className="w-7 h-7 text-emerald-400" />
              Social Media & Portfolio Integration
            </h1>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Manage official portfolio, GitHub, Telegram channels, and social links synchronized across the bot and dashboard.
          </p>
        </div>

        <button
          onClick={fetchSettings}
          className="px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-2 self-start md:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
          Reload Links
        </button>
      </div>

      {/* Quick Showcase Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {activeLinks.map((item) => {
          const val = socialLinks[item.key];
          return (
            <div
              key={item.key}
              className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between gap-3 hover:border-emerald-500/40 transition-all"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <span>{item.icon}</span>
                    <span>{item.label}</span>
                  </div>
                  <div className="text-xs text-indigo-400 mt-1 break-all">{val}</div>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => handleCopy(item.key, val)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 flex items-center gap-1"
                >
                  {copiedKey === item.key ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  Copy
                </button>
                <a
                  href={val}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center gap-1"
                >
                  Visit <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Form */}
      <form
        onSubmit={handleSave}
        className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-400" />
              Configure Social & Channel URLs
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Changes saved here immediately reflect in the Telegram Bot <code>/channels</code> and <code>/social</code> menus.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {LINK_FIELDS.map((field) => (
            <div key={field.key} className="space-y-1">
              <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <span>{field.icon}</span>
                <span>{field.label}</span>
              </label>
              <input
                type="url"
                value={socialLinks[field.key] || ''}
                onChange={(e) =>
                  setSocialLinks((prev) => ({ ...prev, [field.key]: e.target.value }))
                }
                placeholder={field.placeholder}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
              />
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-800">
          <button
            type="submit"
            disabled={saving || loading}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-semibold shadow-lg shadow-emerald-600/20 flex items-center gap-2 disabled:opacity-60"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save & Sync Social Links</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default SocialMediaHub;
