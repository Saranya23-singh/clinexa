import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useScreening } from '../context/ScreeningContext';
import { getDashboardSummary, downloadReportPdf, toggleReminder } from '../api/clinexaApi';
import {
  Activity,
  Stethoscope,
  History,
  Calendar,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  Download,
  FileText,
  User,
  PlusCircle,
  Bell,
  Sparkles,
  ShieldAlert
} from 'lucide-react';

export default function DashboardView() {
  const { user, openAuthModal, isAuthenticated } = useAuth();
  const { setCurrentView, resetScreening, loadHistoricalSession } = useScreening();

  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchSummary = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getDashboardSummary();
      setDashboardData(data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard metrics.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchSummary();
    } else {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  const handleStartNewScreening = () => {
    resetScreening();
    setCurrentView('screening');
  };

  const handleToggleReminder = async (remId) => {
    try {
      await toggleReminder(remId);
      fetchSummary();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDownloadPdf = async (sessionId) => {
    try {
      await downloadReportPdf(sessionId);
    } catch (err) {
      alert('Could not download PDF report: ' + err.message);
    }
  };

  const handleViewSession = (session) => {
    if (loadHistoricalSession) {
      loadHistoricalSession(session);
    }
    setCurrentView('screening');
  };

  if (!isAuthenticated) {
    return (
      <div className="card text-center" style={{ padding: '3.5rem 2rem' }}>
        <div className="empty-state-icon">
          <Activity size={48} className="text-primary" />
        </div>
        <h2>Sign In to Access Your Personal Dashboard</h2>
        <p className="text-muted" style={{ maxWidth: '520px', margin: '0.75rem auto 1.5rem' }}>
          Your personal health workspace keeps an encrypted record of your clinical narratives, HPO normalized phenotypes, screening results, and symptom progressions.
        </p>
        <button
          type="button"
          className="btn btn-primary btn-lg"
          onClick={() => openAuthModal('login')}
        >
          Sign In to Personal Workspace
        </button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="loading-card">
        <div className="loading-spinner" />
        <h3>Retrieving Your Personal Health Records...</h3>
        <p className="text-muted">Loading screening metrics from secure database partition.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert-box alert-error">
        <AlertCircle size={20} />
        <div>
          <strong>Dashboard Connection Error</strong>
          <p>{error}</p>
          <button className="btn btn-sm btn-outline" onClick={fetchSummary} style={{ marginTop: '0.5rem' }}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const metrics = dashboardData?.metrics || {};
  const recentScreenings = dashboardData?.recent_screenings || [];
  const activeSymptoms = dashboardData?.active_symptoms || [];
  const reminders = dashboardData?.reminders || [];
  const recommendedSteps = dashboardData?.recommended_steps || [];

  return (
    <div className="dashboard-container">
      {/* 1. Personalized Greeting Section */}
      <section className="dashboard-hero card">
        <div className="hero-content">
          <div className="hero-badge">
            <User size={16} />
            <span>PERSONAL CLINICAL WORKSPACE</span>
          </div>
          <h1>Welcome, {user?.display_name || user?.email}</h1>
          <p className="hero-description">
            Monitor your clinical symptom progressions, review past Orphanet screening analyses, and generate physician-ready evidence reports.
          </p>
          <div className="hero-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleStartNewScreening}
            >
              <Stethoscope size={18} />
              Start New Guided Screening
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setCurrentView('history')}
            >
              <History size={18} />
              View Full History
            </button>
          </div>
        </div>
      </section>

      {/* 2. Key Health Metrics Row */}
      <section className="metrics-grid">
        <div className="metric-card">
          <div className="metric-icon bg-primary-subtle text-primary">
            <FileText size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Completed Screenings</span>
            <span className="metric-value">{metrics.total_completed_screenings || 0}</span>
            <span className="metric-subtext">Persisted in database</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon bg-secondary-subtle text-secondary">
            <Clock size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Latest Screening</span>
            <span className="metric-value">
              {metrics.latest_screening_date || 'No sessions yet'}
            </span>
            <span className="metric-subtext">Last evaluated narrative</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon bg-amber-subtle text-amber">
            <Activity size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Active Symptoms</span>
            <span className="metric-value">{metrics.active_symptoms_count || 0}</span>
            <span className="metric-subtext">
              <a href="#symptoms" onClick={(e) => { e.preventDefault(); setCurrentView('symptoms'); }}>
                Manage timeline →
              </a>
            </span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon bg-emerald-subtle text-emerald">
            <Bell size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Clinical Reminders</span>
            <span className="metric-value">{metrics.pending_reminders_count || 0}</span>
            <span className="metric-subtext">Pending appointments/checks</span>
          </div>
        </div>
      </section>

      {/* 3. Recommended Next Steps Banner */}
      {recommendedSteps.length > 0 && (
        <section className="card card-recommendations">
          <div className="card-header-clean">
            <div className="header-with-icon">
              <Sparkles size={20} className="text-secondary" />
              <h3>Recommended Next Steps & Clinical Preparation</h3>
            </div>
            <span className="badge badge-subtle">Personalized</span>
          </div>
          <div className="recommendations-list">
            {recommendedSteps.map((step, idx) => (
              <div key={idx} className="recommendation-item">
                <div className="rec-bullet" />
                <div className="rec-text">
                  <strong>{step.title}</strong>
                  <p>{step.description}</p>
                </div>
                {step.action === 'new_screening' && (
                  <button className="btn btn-sm btn-outline" onClick={handleStartNewScreening}>
                    Start Screening
                  </button>
                )}
                {step.action === 'track_symptoms' && (
                  <button className="btn btn-sm btn-outline" onClick={() => setCurrentView('symptoms')}>
                    Track Symptoms
                  </button>
                )}
                {step.action === 'update_profile' && (
                  <button className="btn btn-sm btn-outline" onClick={() => setCurrentView('profile')}>
                    Update Profile
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Two-Column Layout: Recent Screenings & Active Symptoms */}
      <div className="dashboard-grid-2">
        {/* Left: Recent Screening Sessions */}
        <section className="card dashboard-section">
          <div className="card-header-clean">
            <h3>Recent Screening Activity</h3>
            <button
              type="button"
              className="btn btn-text btn-sm"
              onClick={() => setCurrentView('history')}
            >
              View All ({metrics.total_completed_screenings || 0}) →
            </button>
          </div>

          {recentScreenings.length === 0 ? (
            <div className="empty-state-box">
              <Stethoscope size={36} className="text-muted" />
              <h4>No Screenings Completed Yet</h4>
              <p>Start your first guided screening to extract clinical phenotypes and evaluate patterns.</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleStartNewScreening}
              >
                Start First Screening
              </button>
            </div>
          ) : (
            <div className="recent-screenings-list">
              {recentScreenings.map((s) => {
                let badgeClass = 'status-green';
                let outcomeLabel = 'Common / Nonspecific';
                if (s.status === 'POTENTIAL_RARE_DISEASE_PATTERN') {
                  badgeClass = 'status-rose';
                  outcomeLabel = 'Potential Rare Pattern';
                } else if (s.status === 'INSUFFICIENT_EVIDENCE') {
                  badgeClass = 'status-amber';
                  outcomeLabel = 'Insufficient Evidence';
                }

                const topCand = s.candidates && s.candidates.length > 0 ? s.candidates[0].name : 'Nonspecific complaint';

                return (
                  <div key={s.id} className="screening-item-card">
                    <div className="screening-item-top">
                      <div>
                        <span className="session-id-tag">{s.id}</span>
                        <span className="session-date-tag">{s.session_date}</span>
                      </div>
                      <span className={`status-badge ${badgeClass}`}>{outcomeLabel}</span>
                    </div>

                    <p className="screening-item-narrative">
                      "{s.narrative.length > 110 ? s.narrative.slice(0, 110) + '...' : s.narrative}"
                    </p>

                    <div className="screening-item-details">
                      <span><strong>Phenotypes:</strong> {s.observations?.length || 0} mapped</span>
                      <span><strong>Top match:</strong> {topCand}</span>
                    </div>

                    <div className="screening-item-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => handleViewSession(s)}
                      >
                        Review Results
                      </button>
                      <button
                        type="button"
                        className="btn btn-subtle btn-xs"
                        onClick={() => handleDownloadPdf(s.id)}
                        title="Download Clinical PDF"
                      >
                        <Download size={13} />
                        PDF Report
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Active Symptoms & Reminders */}
        <div className="dashboard-right-col">
          {/* Active Symptoms Tracker */}
          <section className="card dashboard-section">
            <div className="card-header-clean">
              <h3>Tracked Symptoms</h3>
              <button
                type="button"
                className="btn btn-text btn-sm"
                onClick={() => setCurrentView('symptoms')}
              >
                Log New →
              </button>
            </div>

            {activeSymptoms.length === 0 ? (
              <div className="empty-state-box">
                <p className="text-muted">No symptoms currently logged in your personal timeline.</p>
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  onClick={() => setCurrentView('symptoms')}
                >
                  <PlusCircle size={14} /> Log First Symptom
                </button>
              </div>
            ) : (
              <div className="symptoms-chips-grid">
                {activeSymptoms.map((sym) => (
                  <div key={sym.id} className="symptom-dashboard-chip">
                    <div className="chip-header">
                      <strong>{sym.symptom_name}</strong>
                      <span className="status-pill status-present">{sym.status}</span>
                    </div>
                    <div className="chip-footer text-muted">
                      <span>{sym.severity || 'Unknown'} severity</span>
                      <span>{sym.recorded_date}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Follow-Up Clinical Reminders */}
          <section className="card dashboard-section">
            <div className="card-header-clean">
              <h3>Follow-Up Reminders</h3>
            </div>
            {reminders.length === 0 ? (
              <p className="text-muted" style={{ padding: '0.75rem 0' }}>No pending clinical reminders.</p>
            ) : (
              <div className="reminders-list">
                {reminders.map((rem) => (
                  <div key={rem.id} className="reminder-item">
                    <input
                      type="checkbox"
                      checked={!!rem.completed}
                      onChange={() => handleToggleReminder(rem.id)}
                      id={`rem-${rem.id}`}
                    />
                    <label htmlFor={`rem-${rem.id}`} className={rem.completed ? 'completed' : ''}>
                      <span>{rem.title}</span>
                      <small className="text-muted">Due: {rem.due_date}</small>
                    </label>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
