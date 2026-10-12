import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useScreening } from '../context/ScreeningContext';
import { listScreeningSessions, deleteScreeningSession, downloadReportPdf } from '../api/clinexaApi';
import {
  History,
  Download,
  Trash2,
  Eye,
  Filter,
  Search,
  Stethoscope,
  Calendar,
  AlertCircle,
  FileText,
  X,
  Layers,
  ChevronRight
} from 'lucide-react';

export default function ScreeningHistoryView() {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const { setCurrentView, resetScreening, loadHistoricalSession } = useScreening();

  const [sessions, setSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterOutcome, setFilterOutcome] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectSession, setInspectSession] = useState(null);

  const fetchSessions = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await listScreeningSessions(50);
      setSessions(data);
    } catch (err) {
      setError(err.message || 'Failed to retrieve screening history.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchSessions();
    } else {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  const handleDelete = async (sessionId) => {
    if (!window.confirm(`Are you sure you want to permanently delete session ${sessionId}?`)) {
      return;
    }
    try {
      await deleteScreeningSession(sessionId);
      setSessions(prev => prev.filter(s => s.id !== sessionId));
      if (inspectSession?.id === sessionId) {
        setInspectSession(null);
      }
    } catch (err) {
      alert('Failed to delete session: ' + err.message);
    }
  };

  const handleDownload = async (sessionId) => {
    try {
      await downloadReportPdf(sessionId);
    } catch (err) {
      alert('Could not download PDF report: ' + err.message);
    }
  };

  const handleOpenInWizard = (session) => {
    if (loadHistoricalSession) {
      loadHistoricalSession(session);
    }
    setCurrentView('screening');
  };

  if (!isAuthenticated) {
    return (
      <div className="card text-center" style={{ padding: '3.5rem 2rem' }}>
        <History size={48} className="text-primary" style={{ margin: '0 auto 1rem' }} />
        <h2>Sign In to View Your Screening History</h2>
        <p className="text-muted" style={{ maxWidth: '480px', margin: '0.5rem auto 1.5rem' }}>
          Your history stores each completed screening session with its original findings and disease rankings.
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => openAuthModal('login')}
        >
          Sign In
        </button>
      </div>
    );
  }

  const filteredSessions = sessions.filter((s) => {
    if (filterOutcome !== 'ALL' && s.status !== filterOutcome) {
      return false;
    }
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchText = (s.narrative || '').toLowerCase();
      const matchId = (s.id || '').toLowerCase();
      const matchCand = (s.candidates || []).some(c => (c.name || '').toLowerCase().includes(query));
      return matchText.includes(query) || matchId.includes(query) || matchCand;
    }
    return true;
  });

  return (
    <div className="history-page-container">
      <div className="page-header card">
        <div className="header-title-row">
          <div>
            <div className="badge badge-subtle">
              <History size={14} />
              <span>PERSISTENT HEALTH RECORDS</span>
            </div>
            <h1>Screening History & Session Archives</h1>
            <p className="text-muted">
              Review previous clinical evaluations, compare phenotype progression, and download formal PDF reports.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => { resetScreening(); setCurrentView('screening'); }}
          >
            <Stethoscope size={16} />
            New Screening
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="history-filter-bar">
          <div className="search-input-wrap">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Search narrative, session ID, or condition..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="outcome-filter-tabs">
            <button
              type="button"
              className={`filter-tab ${filterOutcome === 'ALL' ? 'active' : ''}`}
              onClick={() => setFilterOutcome('ALL')}
            >
              All ({sessions.length})
            </button>
            <button
              type="button"
              className={`filter-tab ${filterOutcome === 'POTENTIAL_RARE_DISEASE_PATTERN' ? 'active' : ''}`}
              onClick={() => setFilterOutcome('POTENTIAL_RARE_DISEASE_PATTERN')}
            >
              Potential Pattern (Red)
            </button>
            <button
              type="button"
              className={`filter-tab ${filterOutcome === 'INSUFFICIENT_EVIDENCE' ? 'active' : ''}`}
              onClick={() => setFilterOutcome('INSUFFICIENT_EVIDENCE')}
            >
              Insufficient Evidence (Yellow)
            </button>
            <button
              type="button"
              className={`filter-tab ${filterOutcome === 'NO_SIGNIFICANT_RARE_DISEASE_PATTERN' ? 'active' : ''}`}
              onClick={() => setFilterOutcome('NO_SIGNIFICANT_RARE_DISEASE_PATTERN')}
            >
              Common / Nonspecific (Green)
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="loading-card">
          <div className="loading-spinner" />
          <p>Loading historical screening records from database...</p>
        </div>
      ) : error ? (
        <div className="alert-box alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="card text-center" style={{ padding: '3.5rem 2rem' }}>
          <FileText size={42} className="text-muted" style={{ margin: '0 auto 1rem' }} />
          <h3>No Screening Records Found</h3>
          <p className="text-muted" style={{ maxWidth: '420px', margin: '0.5rem auto 1.5rem' }}>
            {sessions.length === 0
              ? 'You have not completed any screening sessions yet. Begin your first guided screening to evaluate symptoms.'
              : 'No sessions matched your search or outcome filters.'}
          </p>
          {sessions.length === 0 && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => { resetScreening(); setCurrentView('screening'); }}
            >
              Start First Screening
            </button>
          )}
        </div>
      ) : (
        <div className="sessions-list-grid">
          {filteredSessions.map((session) => {
            let badgeClass = 'status-green';
            let badgeText = 'GREEN: Common / Nonspecific';
            if (session.status === 'POTENTIAL_RARE_DISEASE_PATTERN') {
              badgeClass = 'status-rose';
              badgeText = 'RED: Potential Rare Disease Pattern';
            } else if (session.status === 'INSUFFICIENT_EVIDENCE') {
              badgeClass = 'status-amber';
              badgeText = 'YELLOW: Insufficient Evidence';
            }

            const candidateCount = session.candidates?.length || 0;
            const topCandidate = candidateCount > 0 ? session.candidates[0].name : 'None (Common pattern)';

            return (
              <div key={session.id} className="history-session-card card">
                <div className="session-card-header">
                  <div className="session-meta">
                    <span className="session-id-pill">{session.id}</span>
                    <span className="session-date-pill">
                      <Calendar size={13} /> {session.session_date}
                    </span>
                  </div>
                  <span className={`status-badge ${badgeClass}`}>{badgeText}</span>
                </div>

                <div className="session-narrative-box">
                  <p>"{session.narrative}"</p>
                </div>

                <div className="session-stats-bar">
                  <div className="stat-col">
                    <span className="stat-label">Mapped Phenotypes</span>
                    <span className="stat-val">{session.observations?.length || 0}</span>
                  </div>
                  <div className="stat-col">
                    <span className="stat-label">Candidate Overlaps</span>
                    <span className="stat-val">{candidateCount}</span>
                  </div>
                  <div className="stat-col" style={{ flex: 2 }}>
                    <span className="stat-label">Top Condition</span>
                    <span className="stat-val text-truncate">{topCandidate}</span>
                  </div>
                </div>

                <div className="session-card-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setInspectSession(session)}
                  >
                    <Eye size={15} /> Inspect Details
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleDownload(session.id)}
                  >
                    <Download size={15} /> PDF Report
                  </button>
                  <button
                    type="button"
                    className="btn btn-subtle btn-sm"
                    onClick={() => handleOpenInWizard(session)}
                  >
                    Load in Wizard <ChevronRight size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-icon btn-sm"
                    onClick={() => handleDelete(session.id)}
                    title="Delete record"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Inspection Modal */}
      {inspectSession && (
        <div className="modal-backdrop" onClick={() => setInspectSession(null)}>
          <div className="modal-card-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>Screening Record: {inspectSession.id}</h2>
                <span className="text-muted">Recorded on {inspectSession.session_date}</span>
              </div>
              <button className="modal-close-btn" onClick={() => setInspectSession(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-body">
              {/* Status Banner */}
              <div className={`alert-box alert-${inspectSession.status === 'POTENTIAL_RARE_DISEASE_PATTERN' ? 'rose' : inspectSession.status === 'INSUFFICIENT_EVIDENCE' ? 'amber' : 'green'}`}>
                <strong>Screening Evaluation:</strong> {inspectSession.status_message || inspectSession.status}
              </div>

              {/* Narrative */}
              <div className="detail-section">
                <h4>Reported Narrative</h4>
                <div className="narrative-quote">"{inspectSession.narrative}"</div>
              </div>

              {/* Phenotypes Table */}
              <div className="detail-section">
                <h4>Extracted & Normalized Phenotypes (HPO)</h4>
                {inspectSession.observations?.length === 0 ? (
                  <p className="text-muted">No specific phenotypes mapped.</p>
                ) : (
                  <div className="table-responsive">
                    <table className="clinical-table">
                      <thead>
                        <tr>
                          <th>Finding in Text</th>
                          <th>HPO Term</th>
                          <th>HPO ID</th>
                          <th>Status</th>
                          <th>Information Content (IC)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {inspectSession.observations.map((obs, idx) => (
                          <tr key={idx}>
                            <td>{obs.original_text}</td>
                            <td><strong>{obs.hpo_term}</strong></td>
                            <td><code>{obs.hpo_id}</code></td>
                            <td><span className={`status-pill status-${(obs.status || 'present').toLowerCase()}`}>{obs.status}</span></td>
                            <td>{obs.information_content ? obs.information_content.toFixed(2) : 'N/A'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Candidate Diseases */}
              {inspectSession.candidates?.length > 0 && (
                <div className="detail-section">
                  <h4>Ranked Candidate Rare Diseases</h4>
                  <div className="table-responsive">
                    <table className="clinical-table">
                      <thead>
                        <tr>
                          <th>Rank</th>
                          <th>Disease Name</th>
                          <th>Code</th>
                          <th>Screening Score</th>
                          <th>Coverage</th>
                        </tr>
                      </thead>
                      <tbody>
                        {inspectSession.candidates.slice(0, 5).map((cand, idx) => (
                          <tr key={idx}>
                            <td>#{idx + 1}</td>
                            <td><strong>{cand.name}</strong></td>
                            <td><code>{cand.disease_id}</code></td>
                            <td>{cand.screening_score?.toFixed(1) || 'N/A'}</td>
                            <td>{cand.coverage ? `${(cand.coverage * 100).toFixed(0)}%` : 'N/A'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleDownload(inspectSession.id)}
              >
                <Download size={16} /> Download Official PDF
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setInspectSession(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
