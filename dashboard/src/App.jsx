import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import LoginModal from './components/LoginModal';
import DashboardOverview from './pages/DashboardOverview';
import UserManagement from './pages/UserManagement';
import EducationCenter from './pages/EducationCenter';
import DirectMessaging from './pages/DirectMessaging';
import ChannelManagement from './pages/ChannelManagement';
import DynamicFormBuilder from './pages/DynamicFormBuilder';
import AiAssistantHub from './pages/AiAssistantHub';
import FootballCenter from './pages/FootballCenter';
import SocialMediaHub from './pages/SocialMediaHub';
import SystemSettings from './pages/SystemSettings';
import api from './services/api';

const DashboardContent = () => {
  const { isAuthenticated, activeTab, setActiveTab } = useAuth();
  const [health, setHealth] = useState(null);
  const [userStats, setUserStats] = useState({ om: 0, am: 0, en: 1 });
  const [adminStats, setAdminStats] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [channelDraft, setChannelDraft] = useState('');

  useEffect(() => {
    // Fetch system health
    api
      .get('/health')
      .then((res) => setHealth(res.data))
      .catch((err) => console.error('Health check failed', err));

    // Fetch user language breakdown & admin stats if authenticated
    if (isAuthenticated) {
      api
        .get('/auth/users?limit=1')
        .then((res) => {
          if (res.data?.languageBreakdown) {
            setUserStats(res.data.languageBreakdown);
          }
        })
        .catch(() => {});

      api
        .get('/admin/stats')
        .then((res) => {
          if (res.data?.stats) {
            setAdminStats(res.data.stats);
          }
        })
        .catch(() => {});
    }
  }, [isAuthenticated]);

  const handleSendAiToChannel = (draftText) => {
    setChannelDraft(draftText);
    setActiveTab('channels');
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <DashboardOverview
            health={health}
            userStats={userStats}
            adminStats={adminStats}
            onNavigate={setActiveTab}
          />
        );
      case 'education':
        return <EducationCenter />;
      case 'users':
        return <UserManagement />;
      case 'messages':
        return <DirectMessaging />;
      case 'channels':
        return <ChannelManagement initialDraft={channelDraft} />;
      case 'forms':
        return <DynamicFormBuilder />;
      case 'ai':
        return <AiAssistantHub health={health} onSendToChannel={handleSendAiToChannel} />;
      case 'football':
        return <FootballCenter />;
      case 'social':
        return <SocialMediaHub />;
      case 'settings':
        return <SystemSettings />;
      default:
        return (
          <DashboardOverview
            health={health}
            userStats={userStats}
            adminStats={adminStats}
            onNavigate={setActiveTab}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar
        health={health}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
      />
      <div className="flex-1 flex">
        <Sidebar
          health={health}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />
        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl mx-auto w-full overflow-y-auto">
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
