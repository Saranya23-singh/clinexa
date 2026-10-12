import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  loginUser,
  loginDemoUser,
  registerUser,
  getProfile,
  updateProfile as apiUpdateProfile,
  logoutUser,
  deleteAccount as apiDeleteAccount,
  getAuthToken
} from '../api/clinexaApi';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login'); // 'login' or 'register'

  // Initialize auth on load if token exists in localStorage
  useEffect(() => {
    let isMounted = true;
    async function initAuth() {
      const token = getAuthToken();
      if (token) {
        try {
          const profile = await getProfile();
          if (isMounted) {
            setUser(profile);
          }
        } catch (err) {
          console.warn('Stored session invalid or expired, resetting auth token:', err.message);
          try {
            await logoutUser();
          } catch (e) {}
          if (isMounted) {
            setUser(null);
          }
        }
      }
      if (isMounted) {
        setIsInitializing(false);
      }
    }
    initAuth();
    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (email, password) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const data = await loginUser(email, password);
      setUser(data.user);
      setShowAuthModal(false);
      return data.user;
    } catch (err) {
      const msg = err.message || 'Login failed. Please check your credentials.';
      setAuthError(msg);
      throw new Error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const loginDemo = async () => {
    setIsLoading(true);
    setAuthError(null);
    try {
      let data;
      try {
        data = await loginDemoUser();
      } catch (demoErr) {
        // Fallback to credential login if dedicated demo endpoint fails
        data = await loginUser('clinician@clinexa.org', 'Password123!');
      }
      setUser(data.user);
      setShowAuthModal(false);
      return data.user;
    } catch (err) {
      const msg = err.message || 'Clinician demo login failed. Please verify backend service.';
      setAuthError(msg);
      throw new Error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const data = await registerUser(userData);
      setUser(data.user);
      setShowAuthModal(false);
      return data.user;
    } catch (err) {
      const msg = err.message || 'Registration failed.';
      setAuthError(msg);
      throw new Error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await logoutUser();
    } finally {
      setUser(null);
      setIsLoading(false);
    }
  };

  const updateProfile = async (updates) => {
    const updated = await apiUpdateProfile(updates);
    setUser(updated);
    return updated;
  };

  const deleteAccount = async () => {
    await apiDeleteAccount();
    setUser(null);
  };

  const openAuthModal = (tab = 'login') => {
    setAuthModalTab(tab);
    setAuthError(null);
    setShowAuthModal(true);
  };

  const closeAuthModal = () => {
    setShowAuthModal(false);
    setAuthError(null);
  };

  const value = {
    user,
    isAuthenticated: !!user,
    isInitializing,
    isLoading,
    authError,
    setAuthError,
    login,
    register,
    loginDemo,
    logout,
    updateProfile,
    deleteAccount,
    showAuthModal,
    authModalTab,
    setAuthModalTab,
    openAuthModal,
    closeAuthModal,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
