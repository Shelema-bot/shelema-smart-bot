import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  Radio,
  Plus,
  Send,
  Trash2,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  Users,
  Link2,
  Sparkles,
  X,
  FileText,
} from 'lucide-react';

const ChannelManagement = ({ initialDraft = '' }) => {
  const [channels, setChannels] = useState([]);
  const [broadcasts, setBroadcasts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Composer State
  const [title, setTitle] = useState('');
  const [content, setContent] = useState(initialDraft);
  const [targetType, setTargetType] = useState('channel'); // 'channel' | 'ALL_SUBSCRIBERS'
  const [selectedChannelId, setSelectedChannelId] = useState('');
  const [language, setLanguage] = useState('en');
  const [buttons, setButtons] = useState([]);
  const [newBtnText, setNewBtnText] = useState('');
  const [newBtnUrl, setNewBtnUrl] = useState('');
  const [sending, setSending] = useState(false);

  // Add Channel Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newChannel, setNewChannel] = useState({
    name: '',
    chatId: '',
    inviteUrl: '',
    category: 'official',
    description: '',
  });
  const [savingChannel, setSavingChannel] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  useEffect(() => {
    if (initialDraft) setContent(initialDraft);
  }, [initialDraft]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [chRes, bcRes] = await Promise.all([
        api.get('/channels'),
        api.get('/channels/broadcasts'),
      ]);
      const fetchedChannels = chRes.data?.channels || [];
      setChannels(fetchedChannels);
      setBroadcasts(bcRes.data?.broadcasts || []);
      if (fetchedChannels.length > 0 && !selectedChannelId) {
        setSelectedChannelId(fetchedChannels[0]._id);
      }
    } catch (err) {
      console.error('Failed loading channels:', err);
      showToast('Failed to load channels & broadcasts.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleAddInlineButton = () => {
    if (!newBtnText.trim() || !newBtnUrl.trim()) return;
    setButtons((prev) => [...prev, { text: newBtnText.trim(), url: newBtnUrl.trim() }]);
    setNewBtnText('');
    setNewBtnUrl('');
  };

  const handlePublish = async (mode = 'send') => {
    if (!content.trim()) {
      showToast('Please enter message content first.', 'error');
      return;
    }
    if (targetType === 'channel' && !selectedChannelId) {
      showToast('Please select a target channel.', 'error');
      return;
    }

    setSending(true);
    try {
      const payload = {
        title: title.trim() || 'Platform Announcement',
        content: content.trim(),
        channelId: targetType === 'channel' ? selectedChannelId : undefined,
        targetChatId: targetType === 'ALL_SUBSCRIBERS' ? 'ALL_SUBSCRIBERS' : undefined,
        language,
        buttons,
        mode,
      };
      const res = await api.post('/channels/broadcast', payload);
      showToast(
        res.data?.message || 'Broadcast processed.',
        res.data?.broadcast?.status === 'failed' ? 'error' : 'success'
      );
      if (res.data?.broadcast) {
        setBroadcasts((prev) => [res.data.broadcast, ...prev]);
      }
      if (mode !== 'draft') {
        setTitle('');
        setContent('');
        setButtons([]);
      }
      fetchAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Broadcast failed.', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleRetrySend = async (broadcastId) => {
    try {
      const res = await api.post(`/channels/broadcasts/${broadcastId}/send`);
      showToast(
        res.data?.message || 'Broadcast dispatched.',
        res.data?.dispatchResult?.ok ? 'success' : 'error'
      );
      fetchAll();
    } catch (err) {
      showToast('Failed to send broadcast.', 'error');
    }
  };

  const handleDeleteBroadcast = async (id) => {
    try {
      await api.delete(`/channels/broadcasts/${id}`);
      setBroadcasts((prev) => prev.filter((b) => b._id !== id));
      showToast('Broadcast log deleted.');
    } catch (err) {
      showToast('Failed to delete broadcast.', 'error');
    }
  };

  const handleAddChannel = async (e) => {
    e.preventDefault();
    if (!newChannel.name.trim() || !newChannel.chatId.trim()) return;
    setSavingChannel(true);
    try {
      const res = await api.post('/channels', newChannel);
      setChannels((prev) => [...prev, res.data.channel]);
      setSelectedChannelId(res.data.channel._id);
      setShowAddModal(false);
      setNewChannel({ name: '', chatId: '', inviteUrl: '', category: 'official', description: '' });
      showToast('Channel added to directory!');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not add channel.', 'error');
    } finally {
      setSavingChannel(false);
    }
  };

  const handleDeleteChannel = async (ch) => {
    if (!window.confirm(`Remove "${ch.name}" (${ch.chatId}) from managed channels?`)) return;
    try {
      await api.delete(`/channels/${ch._id}`);
      setChannels((prev) => prev.filter((c) => c._id !== ch._id));
      showToast('Channel removed.');
    } catch (err) {
      showToast('Failed to remove channel.', 'error');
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
            <span className="px-2 py-0.5 text-xs font-semibold bg-sky-500/20 text-sky-300 border border-sky-500/30 rounded-md">
              Module 3
            </span>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Radio className="w-7 h-7 text-sky-400" />
              Channel Management & Broadcast Engine
            </h1>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Manage Telegram channels, compose Markdown announcements with inline buttons, and broadcast to subscribers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchAll}
            className="px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-sky-400' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/30"
          >
            <Plus className="w-4 h-4" />
            Add Channel
          </button>
        </div>
      </div>

      {/* Managed Channels Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {channels.map((ch) => (
          <div
            key={ch._id}
            className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between gap-3 hover:border-sky-500/40 transition-all"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/20">
                    {ch.category}
                  </span>
                  <h3 className="font-bold text-white text-sm mt-2">{ch.name}</h3>
                  <div className="text-xs text-indigo-400 font-mono">{ch.chatId}</div>
                </div>
                <button
                  onClick={() => handleDeleteChannel(ch)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10"
                  title="Remove channel"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              {ch.description && <p className="text-xs text-slate-400 mt-2">{ch.description}</p>}
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span>{ch.broadcastCount || 0} broadcasts</span>
              {ch.inviteUrl && (
                <a
                  href={ch.inviteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sky-400 hover:text-sky-300 flex items-center gap-1 font-medium"
                >
                  Open <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Post Composer + Live Telegram Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Composer */}
        <div className="lg:col-span-3 bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-400" />
            Broadcast Post Composer
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-400 block mb-1">Audience</label>
              <select
                value={targetType}
                onChange={(e) => setTargetType(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="channel">📢 Specific Telegram Channel</option>
                <option value="ALL_SUBSCRIBERS">👥 All Registered Bot Subscribers</option>
              </select>
            </div>

            {targetType === 'channel' ? (
              <div>
                <label className="text-xs font-medium text-slate-400 block mb-1">Target Channel</label>
                <select
                  value={selectedChannelId}
                  onChange={(e) => setSelectedChannelId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  {channels.map((ch) => (
                    <option key={ch._id} value={ch._id}>
                      {ch.name} ({ch.chatId})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="text-xs font-medium text-slate-400 block mb-1">Language Filter</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">🌐 All Languages</option>
                  <option value="en">🇬🇧 English Subscribers</option>
                  <option value="om">🌳 Afaan Oromo Subscribers</option>
                  <option value="am">🇪🇹 Amharic Subscribers</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="text-xs font-medium text-slate-400 block mb-1">Internal Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., 2026/27 CS Exit Exam Mock Announcement"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-400 block mb-1">
              Message Content (Telegram Markdown supported)
            </label>
            <textarea
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your announcement using *bold*, _italic_, or `code`..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>

          {/* Inline URL Buttons */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <label className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-sky-400" />
              Inline Action Buttons (Optional)
            </label>
            <div className="flex flex-wrap gap-2">
              {buttons.map((b, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-300 text-xs"
                >
                  <span>{b.text}</span>
                  <button
                    type="button"
                    onClick={() => setButtons((prev) => prev.filter((_, i) => i !== idx))}
                    className="hover:text-rose-400"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <input
                type="text"
                value={newBtnText}
                onChange={(e) => setNewBtnText(e.target.value)}
                placeholder="Button label (e.g. Open Portal)"
                className="sm:col-span-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white"
              />
              <input
                type="url"
                value={newBtnUrl}
                onChange={(e) => setNewBtnUrl(e.target.value)}
                placeholder="https://..."
                className="sm:col-span-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white"
              />
              <button
                type="button"
                onClick={handleAddInlineButton}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700"
              >
                + Button
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => handlePublish('draft')}
              disabled={sending}
              className="px-4 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
            >
              Save as Draft
            </button>
            <button
              type="button"
              onClick={() => handlePublish('send')}
              disabled={sending}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/25 flex items-center gap-2 disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
              {sending ? 'Publishing...' : 'Publish Now'}
            </button>
          </div>
        </div>

        {/* Live Telegram Preview */}
        <div className="lg:col-span-2 bg-slate-900/70 border border-slate-800 rounded-2xl p-6 flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Live Telegram Channel Preview
            </span>
          </div>

          <div className="bg-[#17212b] rounded-2xl p-4 border border-[#2b5278]/50 flex-1 flex flex-col justify-between shadow-xl">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-700/50 pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-500 flex items-center justify-center text-xs font-bold text-white">
                    📢
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">
                      {targetType === 'ALL_SUBSCRIBERS'
                        ? 'Direct Bot Broadcast'
                        : channels.find((c) => c._id === selectedChannelId)?.name || 'Channel'}
                    </div>
                    <div className="text-[10px] text-sky-400">
                      {targetType === 'ALL_SUBSCRIBERS'
                        ? 'All Active Subscribers'
                        : channels.find((c) => c._id === selectedChannelId)?.chatId || '@channel'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-sm text-slate-100 whitespace-pre-wrap break-words leading-relaxed">
                {content || 'Your announcement preview will appear here as you type...'}
              </div>
            </div>

            {buttons.length > 0 && (
              <div className="mt-4 space-y-1.5">
                {buttons.map((b, i) => (
                  <div
                    key={i}
                    className="bg-[#2b5278] text-white text-center py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5"
                  >
                    <span>{b.text}</span>
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Broadcast History */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-400" />
            Broadcast History & Queue ({broadcasts.length})
          </h3>
        </div>
        {broadcasts.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No broadcast posts recorded yet. Use the composer above to publish or save a draft.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {broadcasts.map((b) => (
              <div key={b._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-800/30">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                        b.status === 'sent'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : b.status === 'failed'
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          : 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                      }`}
                    >
                      {b.status}
                    </span>
                    <span className="font-semibold text-white text-sm">{b.title}</span>
                    <span className="text-xs text-slate-400 font-mono">→ {b.targetLabel || b.targetChatId}</span>
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-2">{b.content}</p>
                  {b.errorMessage && (
                    <div className="text-[11px] text-rose-400">Delivery note: {b.errorMessage}</div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {b.status !== 'sent' && (
                    <button
                      onClick={() => handleRetrySend(b._id)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 text-xs font-semibold flex items-center gap-1"
                    >
                      <Send className="w-3 h-3" /> Send
                    </button>
                  )}
                  <button
                    onClick={() => handleDeleteBroadcast(b._id)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Channel Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <form
            onSubmit={handleAddChannel}
            className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-base">Add Managed Telegram Channel</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Channel Name *</label>
              <input
                required
                value={newChannel.name}
                onChange={(e) => setNewChannel({ ...newChannel, name: e.target.value })}
                placeholder="e.g. CS Department Updates"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Channel Handle or Chat ID *</label>
              <input
                required
                value={newChannel.chatId}
                onChange={(e) => setNewChannel({ ...newChannel, chatId: e.target.value })}
                placeholder="e.g. @my_channel or -1001234567890"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Category</label>
              <select
                value={newChannel.category}
                onChange={(e) => setNewChannel({ ...newChannel, category: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              >
                <option value="official">Official</option>
                <option value="education">Education</option>
                <option value="community">Community</option>
                <option value="football">Football</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Description</label>
              <textarea
                rows={2}
                value={newChannel.description}
                onChange={(e) => setNewChannel({ ...newChannel, description: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingChannel}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
              >
                {savingChannel ? 'Saving...' : 'Save Channel'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ChannelManagement;
