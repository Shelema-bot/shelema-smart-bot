import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  MessageSquare,
  Radio,
  FileSpreadsheet,
  Sparkles,
  Trophy,
  Share2,
  Settings,
  X,
} from 'lucide-react';

const Sidebar = ({ health, mobileOpen = false, onCloseMobile }) => {
  const { activeTab, setActiveTab, t } = useAuth();

  const navigation = [
    { id: 'overview', name: t('overview'), icon: LayoutDashboard },
    { id: 'education', name: 'CS Education', icon: GraduationCap, badge: 'Hub' },
    { id: 'users', name: t('userManagement'), icon: Users, badge: 'Mod 1' },
    { id: 'messages', name: t('directMessaging'), icon: MessageSquare, badge: 'Mod 2' },
    { id: 'channels', name: t('channels'), icon: Radio, badge: 'Mod 3' },
    { id: 'forms', name: t('formBuilder'), icon: FileSpreadsheet, badge: 'Mod 4' },
    { id: 'ai', name: t('aiAssistant'), icon: Sparkles, badge: 'Mod 5' },
    { id: 'football', name: t('footballCenter'), icon: Trophy, badge: 'Mod 6' },
    { id: 'social', name: t('socialMedia'), icon: Share2, badge: 'Mod 8' },
    { id: 'settings', name: t('settings'), icon: Settings },
  ];

  const handleSelect = (id) => {
    setActiveTab(id);
    if (onCloseMobile) onCloseMobile();
  };

  const navContent = (
    <>
      <div className="space-y-1">
        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-3 mb-2">
          Core Modules
        </div>
        {navigation.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.name}</span>
              </div>
              {item.badge && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono ${
                    isActive ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 text-xs text-slate-400 mt-4">
        <div className="font-semibold text-slate-200">Shelema Smart Bot</div>
        <div className="mt-1">Multilingual Enterprise Engine</div>
        <div className="mt-2 text-[11px] text-indigo-400 flex items-center gap-1">
          <span>●</span> {health?.displayTimezone || 'America/New_York'}
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="w-64 border-r border-slate-800 bg-slate-900/40 p-4 flex-col justify-between hidden md:flex min-h-[calc(100vh-4rem)] shrink-0">
        {navContent}
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-slate-900 border-r border-slate-800 p-4 flex flex-col justify-between h-full overflow-y-auto shadow-2xl">
            <div>
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
                <span className="text-sm font-bold text-white">Navigation</span>
                <button
                  onClick={onCloseMobile}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {navContent}
            </div>
          </aside>
        </div>
      )}
    </>
  );
};

export default Sidebar;
