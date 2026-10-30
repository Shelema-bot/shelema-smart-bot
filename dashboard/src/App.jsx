import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import LoginModal from './components/LoginModal';
import DashboardOverview from './pages/DashboardOverview';
import UserManagement from './pages/UserManagement';
import EducationCenter from './pages/EducationCenter';
import DirectMessaging from './pages/DirectMessaging';
import ModulePlaceholder from './components/ModulePlaceholder';
import api from './services/api';

const DashboardContent = () => {
  const { isAuthenticated, activeTab } = useAuth();
  const [health, setHealth] = useState(null);
  const [userStats, setUserStats] = useState({ om: 0, am: 0, en: 1 });

  useEffect(() => {
    // Fetch system health
    api
      .get('/health')
      .then((res) => setHealth(res.data))
      .catch((err) => console.error('Health check failed', err));

    // Fetch user language breakdown if authenticated
    if (isAuthenticated) {
      api
        .get('/auth/users')
        .then((res) => {
          if (res.data?.languageBreakdown) {
            setUserStats(res.data.languageBreakdown);
          }
        })
        .catch(() => {});
    }
  }, [isAuthenticated]);

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return <DashboardOverview health={health} userStats={userStats} />;
      case 'education':
        return <EducationCenter />;
      case 'users':
        return <UserManagement />;
      case 'messages':
        return <DirectMessaging />;
      case 'channels':
        return (
          <ModulePlaceholder
            title="Channel Management Engine"
            moduleNumber="3"
            description="Multi-channel broadcasting, scheduling, announcements, and audience engagement statistics."
            features={[
              'Multi-channel link management',
              'Post composer with rich markdown & inline buttons',
              'Scheduled publication queues',
              'Audience reach & interaction metrics',
            ]}
          />
        );
      case 'forms':
        return (
          <ModulePlaceholder
            title="Dynamic Form Builder"
            moduleNumber="4"
            description="Drag-and-drop form creator with automated sequential Telegram question flows."
            features={[
              'Admin form builder (Text, Number, Date, Phone, Multiple Choice)',
              'Automatic Start Form button generation inside Telegram',
              'Sequential question wizard for subscribers',
              'Direct submission forwarding to administrators & CSV export',
            ]}
          />
        );
      case 'ai':
        return (
          <ModulePlaceholder
            title="AI Assistant Hub"
            moduleNumber="5"
            description="Google Gemini default provider with OpenAI fallback for multilingual chat and content drafting."
            features={[
              'Google Gemini 1.5 Flash integration (Active)',
              'Configurable OpenAI fallback provider',
              'Multilingual caption & announcement generation',
              'Mandatory administrator approval queue before publishing',
            ]}
          />
        );
      case 'football':
        return (
          <ModulePlaceholder
            title="Football Center"
            moduleNumber="6"
            description="Live scores, fixtures, standings, transfers, and notifications for Ethiopian Premier League, EPL, and UEFA Champions League."
            features={[
              'Ethiopian Premier League, English Premier League & UEFA Champions League',
              'Live scores, standings, and top scorer leaderboards',
              'MongoDB Atlas cached API responses to optimize rate limits',
              'Africa/Addis_Ababa timezone with UTC database timestamps',
              'Favourite club reminders & goal alert dispatches',
            ]}
          />
        );
      case 'social':
        return (
          <ModulePlaceholder
            title="Social Media Integration"
            moduleNumber="8"
            description="Interactive social media links showcase referencing personal portfolio and channels."
            features={[
              'Portfolio Website: https://shelema-bot.github.io/portfolio/',
              'GitHub Profile: https://github.com/Shelema-bot',
              'Telegram Channel: https://t.me/ijoolleeortodoksii',
              'Configurable TikTok, Facebook, LinkedIn, YouTube links',
              'Multilingual button labels (Afaan Oromo, Amharic, English)',
            ]}
          />
        );
      case 'settings':
        return (
          <ModulePlaceholder
            title="System Configuration & Preferences"
            moduleNumber="Admin"
            description="Global bot variables, default language selection, API keys, and notification toggles."
            features={[
              'Language defaults (om, am, en)',
              'Telegram bot token & webhook management',
              'Football API cache TTL adjustment',
              'Admin user roles and moderator privileges',
            ]}
          />
        );
      default:
        return <DashboardOverview health={health} userStats={userStats} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar health={health} />
      <div className="flex-1 flex">
        <Sidebar />
        <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full overflow-y-auto">
          {renderContent()}
        </main>
      </div>
      {!isAuthenticated && <LoginModal />}
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <DashboardContent />
    </AuthProvider>
  );
}
