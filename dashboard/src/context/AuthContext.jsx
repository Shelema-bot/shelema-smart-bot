import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { dashboardLocales } from '../locales/dashboardLocales';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => {
    try {
      if (typeof window !== 'undefined' && window.location) {
        const params = new URLSearchParams(window.location.search);
        const queryToken = params.get('token');
        if (queryToken) {
          localStorage.setItem('shelema_bot_token', queryToken);
          // Clean the query parameter from browser address bar
          const cleanUrl = window.location.pathname + (window.location.hash || '');
          window.history.replaceState({}, document.title, cleanUrl);
          return queryToken;
        }
      }
    } catch (e) {
      // Ignore URL parsing errors
    }
    return localStorage.getItem('shelema_bot_token');
  });
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('shelema_bot_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [language, setLanguageState] = useState(() => localStorage.getItem('shelema_bot_lang') || 'en');
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const t = (key) => {
    const bundle = dashboardLocales[language] || dashboardLocales.en;
    return bundle[key] || dashboardLocales.en[key] || key;
  };

  const setLanguage = (lang) => {
    setLanguageState(lang);
    localStorage.setItem('shelema_bot_lang', lang);
  };

  const login = async (email, password) => {
    setIsLoading(true);
    try {
      const res = await api.post('/auth/admin-login', { email, password });
      const { token: receivedToken, user: receivedUser } = res.data;

      setToken(receivedToken);
      setUser(receivedUser);
      localStorage.setItem('shelema_bot_token', receivedToken);
      localStorage.setItem('shelema_bot_user', JSON.stringify(receivedUser));
      return { success: true };
    } catch (error) {
      const message =
        error.response?.data?.message ||
        (error.message?.includes('Network Error') || error.code === 'ERR_NETWORK'
          ? 'Cannot connect to backend server. Ensure backend is running on port 5000.'
          : 'Login failed. Please check credentials.');
      return {
        success: false,
        message,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('shelema_bot_token');
    localStorage.removeItem('shelema_bot_user');
  };

  // Check token validity on mount
  useEffect(() => {
    if (token) {
      api
        .get('/auth/me')
        .then((res) => {
          setUser(res.data.user);
          localStorage.setItem('shelema_bot_user', JSON.stringify(res.data.user));
        })
        .catch(() => {
          logout();
        });
    }
  }, [token]);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token),
        language,
        setLanguage,
        t,
        login,
        logout,
        isLoading,
        activeTab,
        setActiveTab,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
