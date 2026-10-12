import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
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
    isLoading
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [age, setAge] = useState('');
  const [sex, setSex] = useState('');
  const [clinicalContext, setClinicalContext] = useState('');
  const [localError, setLocalError] = useState('');

  if (!showAuthModal) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');

    try {
      if (authModalTab === 'login') {
        await login(email, password);
      } else {
        if (!displayName.trim()) {
          setLocalError('Please enter your full name or preferred display name.');
          return;
        }
        await register({
          email,
          password,
          display_name: displayName.trim(),
          age: age ? parseInt(age) : null,
          sex: sex || null,
          clinical_context: clinicalContext || null
        });
      }
    } catch (err) {
      setLocalError(err.message || 'Authentication failed. Please verify your details.');
    }
  };

  const handleDemoLogin = async () => {
    setLocalError('');
    try {
      await loginDemo();
    } catch (err) {
      setLocalError('Could not log into demo account: ' + err.message);
    }
  };

  return (
    <div className="modal-backdrop" onClick={closeAuthModal}>
      <div className="auth-modal-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={closeAuthModal} aria-label="Close modal">
          <X size={20} />
        </button>

        <div className="auth-modal-header">
          <div className="auth-brand-badge">
            <Shield size={20} className="text-secondary" />
            <span>CLINEXA PORTAL</span>
          </div>
          <h2>{authModalTab === 'login' ? 'Sign In to Your Workspace' : 'Create Personal Profile'}</h2>
          <p className="auth-subtitle">
            {authModalTab === 'login'
              ? 'Access your private screening history, symptom trends, and clinical reports.'
              : 'Secure, encrypted health records grounded in your personal screening journey.'}
          </p>
        </div>

        {/* 1-Click Demo Action */}
        <div className="demo-login-box">
          <div className="demo-login-info">
            <Sparkles size={18} className="text-secondary" />
            <div>
              <strong>Quick Demo Access:</strong>
              <p>Explore as Dr. Alex Rivera (pre-loaded with historical screenings & symptoms)</p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={handleDemoLogin}
            disabled={isLoading}
          >
            1-Click Demo Sign In
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${authModalTab === 'login' ? 'active' : ''}`}
            onClick={() => { setAuthModalTab('login'); setLocalError(''); }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`auth-tab ${authModalTab === 'register' ? 'active' : ''}`}
            onClick={() => { setAuthModalTab('register'); setLocalError(''); }}
          >
            Create Account
          </button>
        </div>

        {/* Errors */}
        {(localError || authError) && (
          <div className="alert-box alert-error">
            <AlertCircle size={18} />
            <span>{localError || authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          {authModalTab === 'register' && (
            <div className="form-group">
              <label htmlFor="reg-name">Full Name / Preferred Display Name *</label>
              <div className="input-with-icon">
                <User size={16} className="input-icon" />
                <input
                  id="reg-name"
                  type="text"
                  placeholder="e.g. Sarah Jenkins"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="auth-email">Email Address *</label>
            <div className="input-with-icon">
              <Mail size={16} className="input-icon" />
              <input
                id="auth-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="auth-pwd">Password *</label>
            <div className="input-with-icon">
              <Lock size={16} className="input-icon" />
              <input
                id="auth-pwd"
                type="password"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          {authModalTab === 'register' && (
            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="reg-age">Age (Optional)</label>
                <input
                  id="reg-age"
                  type="number"
                  min="0"
                  max="120"
                  placeholder="e.g. 32"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="reg-sex">Biological Sex (Optional)</label>
                <select
                  id="reg-sex"
                  value={sex}
                  onChange={(e) => setSex(e.target.value)}
                >
                  <option value="">Select...</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other / Prefer not to say</option>
                </select>
              </div>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={isLoading}
          >
            {isLoading
              ? 'Authenticating...'
              : authModalTab === 'login'
              ? 'Sign In to Workspace'
              : 'Create Personal Account'}
          </button>
        </form>

        <div className="auth-modal-footer">
          <p>
            🔒 All personal records are stored in an encrypted database partition. Clinexa does not sell or distribute personal medical data.
          </p>
        </div>
      </div>
    </div>
  );
}
