import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  MessageSquare,
  Search,
  Send,
  User,
  Clock,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
  Archive,
} from 'lucide-react';

const DirectMessaging = () => {
  const { t } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selectedConvo, setSelectedConvo] = useState(null);
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [totalUnread, setTotalUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const fetchInbox = async () => {
    try {
      setLoading(true);
      const url = statusFilter === 'all' ? '/messages/inbox' : `/messages/inbox?status=${statusFilter}`;
      const res = await api.get(url);
      setConversations(res.data.conversations || []);
      setTotalUnread(res.data.totalUnread || 0);

      // Select first if none selected
      if (!selectedConvo && res.data.conversations?.length > 0) {
        loadConversation(res.data.conversations[0]._id);
      }
    } catch (err) {
      console.error('Failed to load inbox:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadConversation = async (convoId) => {
    try {
      const res = await api.get(`/messages/conversations/${convoId}`);
      setSelectedConvo(res.data.conversation);
      setMessages(res.data.messages || []);
      // Refresh inbox counter
      setConversations((prev) =>
        prev.map((c) => (c._id === convoId ? { ...c, unreadByAdminCount: 0 } : c))
      );
    } catch (err) {
      console.error('Failed to load thread:', err);
    }
  };

  useEffect(() => {
    fetchInbox();
  }, [statusFilter]);

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedConvo || sending) return;

    setSending(true);
    try {
      const res = await api.post(`/messages/conversations/${selectedConvo._id}/reply`, {
        replyText: replyText.trim(),
      });

      setMessages((prev) => [...prev, res.data.message]);
      setReplyText('');
      // Update selected conversation in list
      setConversations((prev) =>
        prev.map((c) =>
          c._id === selectedConvo._id
            ? { ...c, lastMessage: { text: replyText.trim(), senderRole: 'admin', sentAt: new Date() } }
            : c
        )
      );
    } catch (err) {
      alert('Failed to send reply: ' + (err.response?.data?.message || err.message));
    } finally {
      setSending(false);
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    if (!selectedConvo) return;
    try {
      const res = await api.patch(`/messages/conversations/${selectedConvo._id}/status`, {
        status: newStatus,
      });
      setSelectedConvo((prev) => ({ ...prev, status: newStatus }));
      setConversations((prev) =>
        prev.map((c) => (c._id === selectedConvo._id ? { ...c, status: newStatus } : c))
      );
    } catch (err) {
      alert('Failed to update status');
    }
  };

  const statusBadge = (st) => {
    const map = {
      open: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      in_progress: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
      resolved: 'bg-teal-500/10 text-teal-400 border-teal-500/20',
      closed: 'bg-slate-800 text-slate-400 border-slate-700',
    };
    return (
      <span className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded-full border ${map[st] || map.open}`}>
        {st.replace('_', ' ')}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-indigo-400" />
            Support Inbox & Direct Messaging
            {totalUnread > 0 && (
              <span className="text-xs bg-rose-500 text-white font-bold px-2 py-0.5 rounded-full">
                {totalUnread} New
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-400">
            Subscriber inquiries, live replies to Telegram, and support resolution threads.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Status filter buttons */}
          {['all', 'open', 'in_progress', 'resolved'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium capitalize transition-all ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'bg-slate-900 border border-slate-800 text-slate-400 hover:bg-slate-800'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
          <button
            onClick={fetchInbox}
            title="Refresh Inbox"
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Inbox & Chat Container */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[650px]">
        {/* Left: Conversations List */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between overflow-hidden">
          <div className="space-y-2 overflow-y-auto pr-1">
            {loading ? (
              <div className="text-center py-12 text-slate-500 text-xs">Loading conversations...</div>
            ) : conversations.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-xs">
                No support conversations found. When users message /support in Telegram, they appear here.
              </div>
            ) : (
              conversations.map((c) => (
                <button
                  key={c._id}
                  onClick={() => loadConversation(c._id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${
                    selectedConvo?._id === c._id
                      ? 'bg-indigo-500/10 border-indigo-500/50 text-white'
                      : 'bg-slate-800/40 border-slate-800 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-xs flex items-center gap-1.5 truncate">
                      <User className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                      {[c.user?.firstName, c.user?.lastName].filter(Boolean).join(' ') || 'Subscriber'}
                    </span>
                    {statusBadge(c.status)}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate mb-1">
                    {c.lastMessage?.text || c.subject}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800/60">
                    <span className="font-mono text-indigo-400">@{c.user?.username || c.user?.telegramId}</span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-2.5 w-2.5" />
                      {new Date(c.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right: Message Thread & Reply Box */}
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between overflow-hidden">
          {selectedConvo ? (
            <>
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <h4 className="font-bold text-white text-sm flex items-center gap-2">
                    {[selectedConvo.user?.firstName, selectedConvo.user?.lastName].filter(Boolean).join(' ') || 'Subscriber'}
                    <span className="font-mono text-[11px] text-indigo-400">
                      (@{selectedConvo.user?.username || selectedConvo.user?.telegramId})
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Language: <span className="uppercase font-mono text-emerald-400">{selectedConvo.user?.language}</span> • Status: <span className="capitalize">{selectedConvo.status}</span>
                  </p>
                </div>

                {/* Change status actions */}
                <div className="flex items-center gap-1.5">
                  <select
                    value={selectedConvo.status}
                    onChange={(e) => handleUpdateStatus(e.target.value)}
                    className="bg-slate-800 border border-slate-700 text-xs text-slate-200 rounded-lg px-2.5 py-1 outline-none"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>

              {/* Message History */}
              <div className="flex-1 overflow-y-auto space-y-3 py-4 pr-2">
                {messages.map((m) => {
                  const isAdmin = m.senderRole === 'admin';
                  return (
                    <div
                      key={m._id}
                      className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`p-3 rounded-2xl max-w-lg text-xs leading-relaxed ${
                          isAdmin
                            ? 'bg-indigo-600 text-white rounded-br-none shadow-md shadow-indigo-600/20'
                            : 'bg-slate-800 text-slate-100 rounded-bl-none border border-slate-700/60'
                        }`}
                      >
                        <div>{m.content}</div>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-1 px-1">
                        {isAdmin ? '🛡️ Admin' : '👤 Subscriber'} •{' '}
                        {new Date(m.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Reply Form */}
              <form onSubmit={handleSendReply} className="pt-3 border-t border-slate-800 flex gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type your official reply (will be delivered directly to user's Telegram)..."
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-all disabled:opacity-50 shadow-md shadow-indigo-600/25"
                >
                  <Send className="h-3.5 w-3.5" />
                  Reply
                </button>
              </form>
            </>
          ) : (
            <div className="text-center py-24 text-slate-500 text-xs">
              Select a conversation to inspect message thread and send replies.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DirectMessaging;
