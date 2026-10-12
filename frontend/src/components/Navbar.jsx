import React, { useState } from 'react';
import { useScreening } from '../context/ScreeningContext';
import { useAuth } from '../context/AuthContext';
import {
  Activity,
  Stethoscope,
  LayoutDashboard,
  History,
  Calendar,
  Bot,
  User,
  LogOut,
  LogIn,
  ChevronDown,
  Menu,
  X
} from 'lucide-react';

export default function Navbar({ onOpenCompanion }) {
  const { currentView, setCurrentView, resetScreening } = useScreening();
  const { user, isAuthenticated, logout, openAuthModal } = useAuth();
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleStartNew = () => {
    resetScreening();
    setCurrentView('screening');
    setMobileMenuOpen(false);
  };

  const navTo = (view) => {
    setCurrentView(view);
    setMobileMenuOpen(false);
    setUserDropdownOpen(false);
  };

  return (
    <>
      <div className="disclaimer-banner">
        ⚠️ ACADEMIC CLINICAL DECISION-SUPPORT PROTOTYPE — NOT FOR DEFINITIVE DIAGNOSIS OR DIRECT PATIENT TREATMENT
      </div>
      <header className="navbar">
        <div className="navbar-inner">
          <a
            href="#home"
            className="brand-logo"
            onClick={(e) => { e.preventDefault(); navTo('landing'); }}
          >
            <div className="brand-icon">
              <Activity size={22} />
            </div>
            <div>
              <span className="brand-title">CLINEXA</span>
              <span className="brand-tag">Rare Disease Screening</span>
            </div>
          </a>

          <button
            className="mobile-menu-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <nav className={`nav-menu ${mobileMenuOpen ? 'open' : ''}`}>
            <ul className="nav-links">
              <li>
                <span
                  className={`nav-link ${currentView === 'landing' ? 'active' : ''}`}
                  onClick={() => navTo('landing')}
                >
                  Home
                </span>
              </li>
              <li>
                <span
                  className={`nav-link ${currentView === 'screening' ? 'active' : ''}`}
                  onClick={() => navTo('screening')}
                >
                  Screening
                </span>
              </li>

              {/* Personal Authenticated Links */}
              <li>
                <span
                  className={`nav-link ${currentView === 'dashboard' ? 'active' : ''}`}
                  onClick={() => {
                    if (!isAuthenticated) openAuthModal('login');
                    else navTo('dashboard');
                  }}
                >
                  <LayoutDashboard size={15} className="inline-icon" />
                  Dashboard
                </span>
              </li>
              <li>
                <span
                  className={`nav-link ${currentView === 'history' ? 'active' : ''}`}
                  onClick={() => {
                    if (!isAuthenticated) openAuthModal('login');
                    else navTo('history');
                  }}
                >
                  <History size={15} className="inline-icon" />
                  History
                </span>
              </li>
              <li>
                <span
                  className={`nav-link ${currentView === 'symptoms' ? 'active' : ''}`}
                  onClick={() => {
                    if (!isAuthenticated) openAuthModal('login');
                    else navTo('symptoms');
                  }}
                >
                  <Calendar size={15} className="inline-icon" />
                  Symptom Tracker
                </span>
              </li>
              <li>
                <span
                  className={`nav-link ${currentView === 'clinician' ? 'active' : ''}`}
                  onClick={() => navTo('clinician')}
                >
                  Clinician Review
                </span>
              </li>
              <li>
                <span
                  className={`nav-link ${currentView === 'how-it-works' ? 'active' : ''}`}
                  onClick={() => navTo('how-it-works')}
                >
                  Architecture
                </span>
              </li>

              {/* AI Health Companion Trigger */}
              <li>
                <button
                  type="button"
                  className="nav-btn-companion"
                  onClick={onOpenCompanion}
                  title="Open AI Health Companion"
                >
                  <Bot size={16} />
                  <span>AI Companion</span>
                  <span className="companion-pulse" />
                </button>
              </li>

              {/* Start Screening Action */}
              <li>
                <button className="nav-btn-primary" onClick={handleStartNew}>
                  <Stethoscope size={16} />
                  Start Screening
                </button>
              </li>

              {/* User Account / Sign In */}
              <li className="user-nav-item">
                {isAuthenticated ? (
                  <div className="user-profile-menu">
                    <button
                      type="button"
                      className="user-profile-trigger"
                      onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    >
                      <div className="user-avatar-small">
                        {user.display_name ? user.display_name[0].toUpperCase() : 'U'}
                      </div>
                      <span className="user-name-label">{user.display_name || user.email}</span>
                      <ChevronDown size={14} />
                    </button>

                    {userDropdownOpen && (
                      <div className="user-dropdown-card">
                        <div className="user-dropdown-header">
                          <strong>{user.display_name}</strong>
                          <span>{user.email}</span>
                        </div>
                        <div className="user-dropdown-divider" />
                        <button
                          type="button"
                          className="user-dropdown-item"
                          onClick={() => navTo('profile')}
                        >
                          <User size={15} />
                          <span>My Profile & Settings</span>
                        </button>
                        <button
                          type="button"
                          className="user-dropdown-item text-danger"
                          onClick={logout}
                        >
                          <LogOut size={15} />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => openAuthModal('login')}
                  >
                    <LogIn size={15} />
                    <span>Sign In</span>
                  </button>
                )}
              </li>
            </ul>
          </nav>
        </div>
      </header>
    </>
  );
}
