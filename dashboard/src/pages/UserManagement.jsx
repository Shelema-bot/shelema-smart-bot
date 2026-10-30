import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Users, Search, Shield, Globe, Clock, UserCheck } from 'lucide-react';

const UserManagement = () => {
  const { t } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/auth/users');
      setUsers(res.data.users || []);
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filteredUsers = users.filter((u) => {
    const term = search.toLowerCase();
    return (
      u.telegramId?.toLowerCase().includes(term) ||
      u.username?.toLowerCase().includes(term) ||
      u.firstName?.toLowerCase().includes(term) ||
      u.lastName?.toLowerCase().includes(term)
    );
  });

  const languageBadge = (lang) => {
    const map = {
      om: { label: '🌳 Afaan Oromo', bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
      am: { label: '🇪🇹 አማርኛ', bg: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
      en: { label: '🇬🇧 English', bg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' },
    };
    const item = map[lang] || map.en;
    return (
      <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${item.bg}`}>
        {item.label}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Users className="h-5 w-5 text-indigo-400" />
            {t('userManagement')}
          </h2>
          <p className="text-xs text-slate-400">
            Registered subscribers, Telegram identity mapping, and language preferences.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder={t('searchUsers')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/60 uppercase font-mono text-[10px] text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-5 py-3">Telegram User</th>
                <th className="px-5 py-3">Telegram ID</th>
                <th className="px-5 py-3">{t('role')}</th>
                <th className="px-5 py-3">Language</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Last Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-slate-500">
                    Loading users from MongoDB Atlas...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-slate-500">
                    No registered users found. Users appear automatically upon typing /start in Telegram.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-100">
                        {[u.firstName, u.lastName].filter(Boolean).join(' ') || 'Anonymous'}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {u.username ? `@${u.username}` : 'No username'}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-indigo-400">{u.telegramId}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded-md ${
                          u.role === 'admin'
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">{languageBadge(u.language)}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                          u.isBlocked ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        ● {u.isBlocked ? t('suspended') : t('active')}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">
                      {u.lastActiveAt ? new Date(u.lastActiveAt).toLocaleString() : 'N/A'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default UserManagement;
