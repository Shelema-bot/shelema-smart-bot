import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  Users,
  Search,
  RefreshCw,
  UserPlus,
  ShieldAlert,
  ShieldCheck,
  Ban,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';

const UserManagement = () => {
  const { t } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all'); // 'all' | 'admin' | 'moderator' | 'user' | 'blocked'
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [toast, setToast] = useState(null);

  // Add User Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newUser, setNewUser] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    username: '',
    telegramId: '',
    role: 'user',
    language: 'en',
  });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/auth/users?limit=100');
      setUsers(res.data.users || []);
    } catch (err) {
      console.error('Failed to load users:', err);
      showToast('Failed to load users.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRoleChange = async (userObj, newRole) => {
    setUpdatingId(userObj._id);
    try {
      await api.put(`/admin/users/${userObj._id}/role`, { role: newRole });
      setUsers((prev) =>
        prev.map((u) =>
          u._id === userObj._id ? { ...u, role: newRole, isAdmin: newRole === 'admin' } : u
        )
      );
      showToast(`Updated ${userObj.firstName || userObj.telegramId} to ${newRole.toUpperCase()}.`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Role update failed.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleBlock = async (userObj) => {
    setUpdatingId(userObj._id);
    try {
      const nextBlocked = !userObj.isBlocked;
      await api.put(`/admin/users/${userObj._id}/status`, { isBlocked: nextBlocked });
      setUsers((prev) =>
        prev.map((u) => (u._id === userObj._id ? { ...u, isBlocked: nextBlocked } : u))
      );
      showToast(
        `${userObj.firstName || userObj.telegramId} is now ${nextBlocked ? 'Suspended' : 'Active'}.`
      );
    } catch (err) {
      showToast(err.response?.data?.message || 'Status update failed.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await api.post('/admin/users', newUser);
      if (res.data?.user) {
        setUsers((prev) => [res.data.user, ...prev]);
      }
      setShowAddModal(false);
      setNewUser({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        username: '',
        telegramId: '',
        role: 'user',
        language: 'en',
      });
      showToast('User account created successfully!');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to register user.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const term = search.toLowerCase();
      const matchesSearch =
        !term ||
        u.telegramId?.toLowerCase().includes(term) ||
        u.username?.toLowerCase().includes(term) ||
        u.email?.toLowerCase().includes(term) ||
        u.firstName?.toLowerCase().includes(term) ||
        u.lastName?.toLowerCase().includes(term);

      if (!matchesSearch) return false;
      if (roleFilter === 'blocked') return Boolean(u.isBlocked);
      if (roleFilter !== 'all') return u.role === roleFilter;
      return true;
    });
  }, [users, search, roleFilter]);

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
              Module 1
            </span>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Users className="h-6 w-6 text-indigo-400" />
              {t('userManagement')}
            </h2>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Manage Telegram subscribers, assign RBAC roles (Admin / Moderator / Student), and control account access.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchUsers}
            className="px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/30"
          >
            <UserPlus className="h-4 w-4" />
            Add User
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/40 p-3 rounded-xl border border-slate-800">
        <div className="relative w-full sm:w-80">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder={t('searchUsers')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs self-start sm:self-auto">
          {[
            { id: 'all', label: `All (${users.length})` },
            { id: 'admin', label: `Admins (${users.filter((u) => u.role === 'admin').length})` },
            { id: 'moderator', label: `Moderators (${users.filter((u) => u.role === 'moderator').length})` },
            { id: 'user', label: `Students (${users.filter((u) => u.role === 'user').length})` },
            { id: 'blocked', label: `Blocked (${users.filter((u) => u.isBlocked).length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setRoleFilter(tab.id)}
              className={`px-2.5 py-1.5 rounded-md font-medium transition-all ${
                roleFilter === tab.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/60 uppercase font-mono text-[10px] text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-5 py-3">User / Identity</th>
                <th className="px-5 py-3">Telegram ID</th>
                <th className="px-5 py-3">{t('role')}</th>
                <th className="px-5 py-3">Language</th>
                <th className="px-5 py-3">{t('status')}</th>
                <th className="px-5 py-3">Last Active</th>
                <th className="px-5 py-3 text-right">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-8 text-slate-500">
                    Loading users from MongoDB Atlas...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-8 text-slate-500">
                    No matching users found.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-100">
                        {[u.firstName, u.lastName].filter(Boolean).join(' ') || u.fullName || 'Anonymous'}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {u.username ? `@${u.username}` : 'No handle'}
                        {u.email ? ` • ${u.email}` : ''}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-indigo-400">{u.telegramId}</td>
                    <td className="px-5 py-3.5">
                      <select
                        value={u.role || 'user'}
                        disabled={updatingId === u._id}
                        onChange={(e) => handleRoleChange(u, e.target.value)}
                        className={`text-[11px] font-semibold uppercase rounded-lg px-2 py-1 border bg-slate-950 focus:outline-none cursor-pointer ${
                          u.role === 'admin'
                            ? 'border-rose-500/40 text-rose-300'
                            : u.role === 'moderator'
                            ? 'border-amber-500/40 text-amber-300'
                            : 'border-slate-700 text-slate-300'
                        }`}
                      >
                        <option value="user">USER</option>
                        <option value="moderator">MODERATOR</option>
                        <option value="admin">ADMIN</option>
                      </select>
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
                      {u.lastActiveAt ? new Date(u.lastActiveAt).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={updatingId === u._id}
                        onClick={() => handleToggleBlock(u)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-all ${
                          u.isBlocked
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                            : 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500/20'
                        }`}
                      >
                        {u.isBlocked ? (
                          <>
                            <ShieldCheck className="w-3 h-3" /> Unblock
                          </>
                        ) : (
                          <>
                            <Ban className="w-3 h-3" /> Block
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Register User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <form
            onSubmit={handleCreateUser}
            className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-indigo-400" />
                Register New User Account
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">First Name</label>
                <input
                  value={newUser.firstName}
                  onChange={(e) => setNewUser({ ...newUser, firstName: e.target.value })}
                  placeholder="Abebe"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Last Name</label>
                <input
                  value={newUser.lastName}
                  onChange={(e) => setNewUser({ ...newUser, lastName: e.target.value })}
                  placeholder="Bikila"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Email Address *</label>
              <input
                required
                type="email"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                placeholder="student@haramaya.edu.et"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Password (min 4 chars) *</label>
              <input
                required
                type="password"
                minLength={4}
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                placeholder="••••••••"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Role</label>
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="user">Student (User)</option>
                  <option value="moderator">Moderator</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Language</label>
                <select
                  value={newUser.language}
                  onChange={(e) => setNewUser({ ...newUser, language: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="en">English</option>
                  <option value="om">Afaan Oromo</option>
                  <option value="am">Amharic</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Telegram ID (Optional)</label>
              <input
                value={newUser.telegramId}
                onChange={(e) => setNewUser({ ...newUser, telegramId: e.target.value })}
                placeholder="Leave blank to auto-assign web ID"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono"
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
                disabled={creating}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
              >
                {creating ? 'Registering...' : 'Register User'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
