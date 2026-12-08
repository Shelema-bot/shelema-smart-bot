import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Bot, Globe, LogOut, ShieldCheck, Activity, Menu, X } from 'lucide-react';

const Navbar = ({ health, mobileMenuOpen, onToggleMobileMenu }) => {
  const { user, logout, language, setLanguage, t, isAuthenticated } = useAuth();

  return (
    <header className="h-16 border-b border-slate-800 bg-slate-900/80 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-3">
        {/* Mobile Sidebar Toggle */}
        <button
          type="button"
          onClick={onToggleMobileMenu}
          aria-label="Toggle navigation menu"
          className="md:hidden p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/60"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20 shrink-0">
          <Bot className="h-6 w-6" />
        </div>
        <div>
          <h1 className="font-bold text-base sm:text-lg text-white leading-tight flex items-center gap-2">
            <span className="truncate">{t('appName')}</span>
            <span className="text-xs bg-indigo-500/20 text-indigo-400 font-medium px-2 py-0.5 rounded-full border border-indigo-500/30">
              v2.0
            </span>
          </h1>
          <p className="text-xs text-slate-400 hidden sm:block">{t('appSubtitle')}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        {/* Backend health status badge */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium bg-slate-800 border border-slate-700/60">
          <Activity
            className={`h-3.5 w-3.5 ${
              health?.status === 'ok' ? 'text-emerald-400 animate-pulse' : 'text-amber-400'
            }`}
          />
          <span className="text-slate-300">
            {health?.database?.status === 'connected' ? 'Atlas Connected' : 'Server Online'}
          </span>
        </div>

        {/* Language selector */}
        <div className="flex items-center gap-1.5 bg-slate-800 border border-slate-700/60 rounded-lg p-1">
          <Globe className="h-4 w-4 text-slate-400 ml-1.5 hidden sm:block" />
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="bg-transparent text-xs text-slate-200 border-none outline-none cursor-pointer pr-1 sm:pr-2 py-1 font-medium"
          >
            <option value="en" className="bg-slate-900 text-slate-100">
              🇬🇧 English
            </option>
            <option value="om" className="bg-slate-900 text-slate-100">
              🌳 Afaan Oromo
            </option>
            <option value="am" className="bg-slate-900 text-slate-100">
              🇪🇹 አማርኛ
            </option>
          </select>
        </div>

        {/* User profile / Logout */}
        {isAuthenticated && (
          <div className="flex items-center gap-3 pl-2 border-l border-slate-800">
            <div className="text-right hidden md:block">
              <div className="text-xs font-semibold text-slate-200 flex items-center gap-1 justify-end">
                <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" />
                {user?.fullName || 'Administrator'}
              </div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">{user?.role}</div>
            </div>
            <button
              onClick={logout}
              title={t('logout')}
              className="p-2 rounded-lg bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 text-slate-300 transition-all border border-slate-700/60"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
