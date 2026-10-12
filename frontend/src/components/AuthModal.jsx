import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useScreening } from '../context/ScreeningContext';
import { X, Lock, Mail, User, Shield, Sparkles, AlertCircle } from 'lucide-react';

export default function AuthModal() {
  const {
    showAuthModal,
    closeAuthModal,
    authModalTab,
    setAuthModalTab,
    login,
    register,
    loginDemo,
    authError,
    setAuthError,
    isLoading
  } = useAuth();

  const { setCurrentView } = useScreening();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [age, setAge] = useState('');
  const [sex, setSex] = useState('');
  const [clinicalContext, setClinicalContext] = useState('');
  const [localError, setLocalError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && showAuthModal) {
        closeAuthModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showAuthModal, closeAuthModal]);

  if (!showAuthModal) return null;

  const isBusy = isSubmitting || isDemoLoading || isLoading;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isBusy) return;

    setLocalError('');
    if (setAuthError) setAuthError(null);
    setIsSubmitting(true);

    try {
      if (authModalTab === 'login') {
        await login(email, password);
      } else {
        if (!displayName.trim()) {
          setLocalError('Please enter your full name or preferred display name.');
          setIsSubmitting(false);
          return;
        }
        await register({
          email,
          password,
          display_name: displayName.trim(),
          age: age ? parseInt(age, 10) : null,
          sex: sex || null,
          clinical_context: clinicalContext || null
        });
      }

      // Successful authentication: navigate to dashboard
      closeAuthModal();
      if (setCurrentView) {
        setCurrentView('dashboard');
      }
    } catch (err) {
      setLocalError(err.message || 'Authentication failed. Please verify your details.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    if (isBusy) return;

    setLocalError('');
    if (setAuthError) setAuthError(null);
    setIsDemoLoading(true);

    try {
      await loginDemo();
      closeAuthModal();
      if (setCurrentView) {
        setCurrentView('dashboard');
      }
    } catch (err) {
      setLocalError(err.message || 'Could not log into demo account. Please retry.');
    } finally {
      setIsDemoLoading(false);
    }
  };

  return (
    <div
      className="auth-modal-overlay"
      onClick={closeAuthModal}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="auth-modal-container" onClick={(e) => e.stopPropagation()}>
        {/* 1. Dedicated Header Row: Brand, Close Button, Title & Description */}
        <div className="auth-modal-header">
          <div className="auth-modal-brand-row">
            <div className="auth-brand-badge">
              <Shield size={16} className="text-secondary" />
              <span>CLINEXA CLINICAL PORTAL</span>
            </div>
            <button
              type="button"
              className="auth-close-btn"
              onClick={closeAuthModal}
              aria-label="Close dialog"
            >
              <X size={20} />
            </button>
          </div>

          <h2 id="auth-modal-title" className="auth-modal-title">
            {authModalTab === 'login' ? 'Sign In to Workspace' : 'Create Personal Profile'}
          </h2>

          <p className="auth-modal-desc">
            {authModalTab === 'login'
              ? 'Access your private screening history, symptom trends, and clinical reports.'
              : 'Secure, encrypted health records grounded in your personal screening journey.'}
          </p>
        </div>

        {/* Scrollable Form Body */}
        <div className="auth-modal-body">
          {/* 2. Clearly Separated Demo-Access Card (Secondary Action) */}
          <div className="auth-demo-card">
            <div className="auth-demo-info">
              <div className="auth-demo-icon">
                <Sparkles size={16} />
              </div>
              <div className="auth-demo-text">
                <strong>Quick Clinician Demo Access</strong>
                <span>Explore as Dr. Alex Rivera with pre-loaded screenings & symptoms</span>
              </div>
            </div>
            <button
              type="button"
              id="demo-login-btn"
              className="btn btn-secondary btn-sm auth-demo-btn"
              onClick={handleDemoLogin}
              disabled={isBusy}
            >
              {isDemoLoading ? 'Signing In...' : 'Log in as Dr. Alex Rivera (Demo)'}
            </button>
          </div>

          {/* 3. Tab Selector */}
          <div className="auth-tab-bar" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={authModalTab === 'login'}
              className={`auth-tab-button ${authModalTab === 'login' ? 'active' : ''}`}
              onClick={() => { setAuthModalTab('login'); setLocalError(''); }}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authModalTab === 'register'}
              className={`auth-tab-button ${authModalTab === 'register' ? 'active' : ''}`}
              onClick={() => { setAuthModalTab('register'); setLocalError(''); }}
            >
              Create Account
            </button>
          </div>

          {/* Errors */}
          {(localError || authError) && (
            <div className="alert-box alert-error auth-alert">
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{localError || authError}</span>
            </div>
          )}

          {/* 4. Vertically stacked form with full-width fields */}
          <form onSubmit={handleSubmit} className="auth-stacked-form">
            {authModalTab === 'register' && (
              <div className="auth-form-field">
                <label htmlFor="reg-name" className="auth-form-label">Full Name / Preferred Display Name *</label>
                <div className="auth-input-wrapper">
                  <User size={16} className="auth-input-icon" />
                  <input
                    id="reg-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    className="auth-input"
                    placeholder="e.g. Dr. Sarah Jenkins"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            <div className="auth-form-field">
              <label htmlFor="auth-email" className="auth-form-label">Email Address *</label>
              <div className="auth-input-wrapper">
                <Mail size={16} className="auth-input-icon" />
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="username email"
                  className="auth-input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="auth-form-field">
              <label htmlFor="auth-pwd" className="auth-form-label">Password *</label>
              <div className="auth-input-wrapper">
                <Lock size={16} className="auth-input-icon" />
                <input
                  id="auth-pwd"
                  name="password"
                  type="password"
                  autoComplete={authModalTab === 'login' ? 'current-password' : 'new-password'}
                  className="auth-input"
                  placeholder={authModalTab === 'login' ? 'Enter your password' : 'At least 6 characters'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            {authModalTab === 'register' && (
              <div className="auth-form-row">
                <div className="auth-form-field">
                  <label htmlFor="reg-age" className="auth-form-label">Age (Optional)</label>
                  <input
                    id="reg-age"
                    type="number"
                    min="0"
                    max="120"
                    className="auth-input"
                    placeholder="e.g. 32"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                  />
                </div>
                <div className="auth-form-field">
                  <label htmlFor="reg-sex" className="auth-form-label">Biological Sex</label>
                  <select
                    id="reg-sex"
                    className="auth-input auth-select"
                    value={sex}
                    onChange={(e) => setSex(e.target.value)}
                  >
                    <option value="">Select...</option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other / Unspecified</option>
                  </select>
                </div>
              </div>
            )}

            <button
              type="submit"
              id="auth-submit-btn"
              className="btn btn-primary auth-submit-btn"
              disabled={isBusy}
            >
              {isSubmitting
                ? 'Authenticating...'
                : authModalTab === 'login'
                ? 'Sign In to Workspace'
                : 'Create Personal Account'}
            </button>
          </form>
        </div>

        {/* 5. Compact Privacy Notice at Bottom */}
        <div className="auth-modal-footer">
          <Shield size={14} className="text-secondary" style={{ flexShrink: 0 }} />
          <span>Encrypted partition storage. Clinexa adheres to biomedical privacy standards.</span>
        </div>
      </div>
    </div>
  );
}
