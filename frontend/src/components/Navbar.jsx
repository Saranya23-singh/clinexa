import React, { useState, useEffect, useRef } from 'react';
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
  X,
  Layers,
  BookOpen,
  ShieldCheck
} from 'lucide-react';

export default function Navbar({ onOpenCompanion }) {
  const { currentView, setCurrentView, resetScreening } = useScreening();
  const { user, isAuthenticated, logout, openAuthModal } = useAuth();
  
  const [toolsDropdownOpen, setToolsDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const toolsMenuRef = useRef(null);
  const userMenuRef = useRef(null);

  // Close dropdowns on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(event.target)) {
        setToolsDropdownOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Prevent background scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const handleStartNew = () => {
    resetScreening();
    setCurrentView('screening');
    setMobileMenuOpen(false);
    setToolsDropdownOpen(false);
  };

  const navTo = (view) => {
    setCurrentView(view);
    setMobileMenuOpen(false);
    setUserDropdownOpen(false);
    setToolsDropdownOpen(false);
  };

  const isToolsActive = ['symptoms', 'clinician', 'how-it-works'].includes(currentView);

  return (
    <>
      <div className="disclaimer-banner">
        ⚠️ ACADEMIC CLINICAL DECISION-SUPPORT PROTOTYPE — NOT FOR DEFINITIVE DIAGNOSIS OR DIRECT PATIENT TREATMENT
      </div>

      <header className="navbar">
        <div className="navbar-inner">
          {/* 1. Left: Brand Logo */}
          <a
            href="#home"
            className="brand-logo"
            onClick={(e) => { e.preventDefault(); navTo('landing'); }}
          >
            <div className="brand-icon">
              <Activity size={22} />
            </div>
            <div className="brand-text-col">
              <span className="brand-title">CLINEXA</span>
              <span className="brand-tag">Rare Disease Screening</span>
            </div>
          </a>

          {/* 2. Center: Desktop Core Navigation (hidden on mobile/tablet) */}
          <nav className="desktop-nav">
            <ul className="nav-links">
              <li>
                <button
                  type="button"
                  className={`nav-link-btn ${currentView === 'landing' ? 'active' : ''}`}
                  onClick={() => navTo('landing')}
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={`nav-link-btn ${currentView === 'screening' ? 'active' : ''}`}
                  onClick={() => navTo('screening')}
                >
                  Screening
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={`nav-link-btn ${currentView === 'dashboard' ? 'active' : ''}`}
                  onClick={() => {
                    if (!isAuthenticated) openAuthModal('login');
                    else navTo('dashboard');
                  }}
                >
                  <LayoutDashboard size={14} className="inline-icon" />
                  Dashboard
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={`nav-link-btn ${currentView === 'history' ? 'active' : ''}`}
                  onClick={() => {
                    if (!isAuthenticated) openAuthModal('login');
                    else navTo('history');
                  }}
                >
                  <History size={14} className="inline-icon" />
                  History
                </button>
              </li>

              {/* Consolidated Secondary Tools Dropdown */}
              <li className="nav-dropdown-item" ref={toolsMenuRef}>
                <button
                  type="button"
                  className={`nav-link-btn dropdown-trigger ${isToolsActive ? 'active' : ''}`}
                  onClick={() => setToolsDropdownOpen(!toolsDropdownOpen)}
                  aria-expanded={toolsDropdownOpen}
                >
                  <span>Clinical Tools</span>
                  <ChevronDown size={14} className={`dropdown-chevron ${toolsDropdownOpen ? 'rotated' : ''}`} />
                </button>

                {toolsDropdownOpen && (
                  <div className="nav-dropdown-menu">
                    <button
                      type="button"
                      className={`dropdown-menu-item ${currentView === 'symptoms' ? 'active' : ''}`}
                      onClick={() => navTo('symptoms')}
                    >
                      <Calendar size={15} className="dropdown-icon" />
                      <div>
                        <strong>Symptom Tracker</strong>
                        <span>Longitudinal timeline &amp; progression</span>
                      </div>
                    </button>
                    <button
                      type="button"
                      className={`dropdown-menu-item ${currentView === 'clinician' ? 'active' : ''}`}
                      onClick={() => navTo('clinician')}
                    >
                      <Stethoscope size={15} className="dropdown-icon" />
                      <div>
                        <strong>Clinician Review</strong>
                        <span>Physician decision-support panel</span>
                      </div>
                    </button>
                    <button
                      type="button"
                      className={`dropdown-menu-item ${currentView === 'how-it-works' ? 'active' : ''}`}
                      onClick={() => navTo('how-it-works')}
                    >
                      <BookOpen size={15} className="dropdown-icon" />
                      <div>
                        <strong>Architecture &amp; Methodology</strong>
                        <span>HPO &amp; Orphanet inference pipeline</span>
                      </div>
                    </button>
                  </div>
                )}
              </li>
            </ul>
          </nav>

          {/* 3. Right: Desktop Action Buttons */}
          <div className="desktop-actions">
            {/* AI Health Companion Trigger */}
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

            {/* Start Screening Primary Action */}
            <button
              type="button"
              className="nav-btn-primary"
              onClick={handleStartNew}
            >
              <Stethoscope size={16} />
              <span>Start Screening</span>
            </button>

            {/* User Account / Profile Dropdown */}
            {isAuthenticated ? (
              <div className="user-profile-menu" ref={userMenuRef}>
                <button
                  type="button"
                  className="user-profile-trigger"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  aria-expanded={userDropdownOpen}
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
                      <span>My Profile &amp; Settings</span>
                    </button>
                    <button
                      type="button"
                      className="user-dropdown-item text-danger"
                      onClick={() => { setUserDropdownOpen(false); logout(); }}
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
                className="btn btn-outline btn-sm nav-sign-in-btn"
                onClick={() => openAuthModal('login')}
              >
                <LogIn size={15} />
                <span>Sign In</span>
              </button>
            )}
          </div>

          {/* 4. Tablet & Mobile Hamburger Trigger */}
          <div className="mobile-header-controls">
            <button
              type="button"
              className="mobile-btn-companion"
              onClick={onOpenCompanion}
              aria-label="Open AI Companion"
            >
              <Bot size={18} />
              <span className="companion-pulse" />
            </button>
            <button
              type="button"
              className="mobile-menu-toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </header>

      {/* 5. Mobile Navigation Drawer & Backdrop */}
      {mobileMenuOpen && (
        <div
          className="navbar-mobile-backdrop"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="navbar-mobile-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mobile-drawer-header">
              <div className="brand-logo">
                <div className="brand-icon">
                  <Activity size={20} />
                </div>
                <span className="brand-title">CLINEXA</span>
              </div>
              <button
                type="button"
                className="mobile-drawer-close"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
              >
                <X size={22} />
              </button>
            </div>

            <div className="mobile-drawer-body">
              <div className="mobile-nav-group">
                <span className="mobile-group-title">MAIN NAVIGATION</span>
                <button
                  type="button"
                  className={`mobile-nav-link ${currentView === 'landing' ? 'active' : ''}`}
                  onClick={() => navTo('landing')}
                >
                  Home
                </button>
                <button
                  type="button"
                  className={`mobile-nav-link ${currentView === 'screening' ? 'active' : ''}`}
                  onClick={() => navTo('screening')}
                >
                  Guided Screening
                </button>
                <button
                  type="button"
                  className={`mobile-nav-link ${currentView === 'dashboard' ? 'active' : ''}`}
                  onClick={() => {
                    if (!isAuthenticated) openAuthModal('login');
                    else navTo('dashboard');
                  }}
                >
                  <LayoutDashboard size={16} />
                  Personal Dashboard
                </button>
                <button
                  type="button"
                  className={`mobile-nav-link ${currentView === 'history' ? 'active' : ''}`}
                  onClick={() => {
                    if (!isAuthenticated) openAuthModal('login');
                    else navTo('history');
                  }}
                >
                  <History size={16} />
                  Screening History
                </button>
              </div>

              <div className="mobile-nav-group">
                <span className="mobile-group-title">CLINICAL TOOLS</span>
                <button
                  type="button"
                  className={`mobile-nav-link ${currentView === 'symptoms' ? 'active' : ''}`}
                  onClick={() => {
                    if (!isAuthenticated) openAuthModal('login');
                    else navTo('symptoms');
                  }}
                >
                  <Calendar size={16} />
                  Symptom Tracker
                </button>
                <button
                  type="button"
                  className={`mobile-nav-link ${currentView === 'clinician' ? 'active' : ''}`}
                  onClick={() => navTo('clinician')}
                >
                  <Stethoscope size={16} />
                  Clinician Review
                </button>
                <button
                  type="button"
                  className={`mobile-nav-link ${currentView === 'how-it-works' ? 'active' : ''}`}
                  onClick={() => navTo('how-it-works')}
                >
                  <BookOpen size={16} />
                  Architecture &amp; Methodology
                </button>
              </div>

              <div className="mobile-nav-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-block mobile-action-btn"
                  onClick={handleStartNew}
                >
                  <Stethoscope size={17} />
                  <span>Start New Screening</span>
                </button>
                <button
                  type="button"
                  className="nav-btn-companion btn-block mobile-companion-btn"
                  onClick={() => { setMobileMenuOpen(false); onOpenCompanion(); }}
                >
                  <Bot size={17} />
                  <span>Open AI Health Companion</span>
                  <span className="companion-pulse" />
                </button>
              </div>
            </div>

            <div className="mobile-drawer-footer">
              {isAuthenticated ? (
                <div className="mobile-user-section">
                  <div className="mobile-user-info">
                    <div className="user-avatar-small">
                      {user.display_name ? user.display_name[0].toUpperCase() : 'U'}
                    </div>
                    <div className="mobile-user-text">
                      <strong>{user.display_name}</strong>
                      <span>{user.email}</span>
                    </div>
                  </div>
                  <div className="mobile-user-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => navTo('profile')}
                    >
                      <User size={14} /> Profile
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm text-danger"
                      onClick={() => { setMobileMenuOpen(false); logout(); }}
                    >
                      <LogOut size={14} /> Sign Out
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-outline btn-block"
                  onClick={() => { setMobileMenuOpen(false); openAuthModal('login'); }}
                >
                  <LogIn size={16} />
                  <span>Sign In / Create Account</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

