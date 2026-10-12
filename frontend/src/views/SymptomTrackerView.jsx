import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getSymptomsTimeline, recordSymptom, updateSymptom, deleteSymptom } from '../api/clinexaApi';
import {
  Calendar,
  PlusCircle,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Trash2,
  Edit2,
  TrendingUp,
  AlertCircle,
  Activity,
  Layers
} from 'lucide-react';

export default function SymptomTrackerView() {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const [symptoms, setSymptoms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Form State
  const [symptomName, setSymptomName] = useState('');
  const [status, setStatus] = useState('PRESENT');
  const [severity, setSeverity] = useState('MODERATE');
  const [progression, setProgression] = useState('STABLE');
  const [recordedDate, setRecordedDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchSymptoms = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getSymptomsTimeline();
      setSymptoms(data);
    } catch (err) {
      setError(err.message || 'Failed to load symptoms timeline.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchSymptoms();
    } else {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  const handleAddSymptom = async (e) => {
    e.preventDefault();
    if (!symptomName.trim()) return;

    setIsSubmitting(true);
    try {
      const newSym = await recordSymptom({
        symptom_name: symptomName.trim(),
        status,
        severity,
        progression,
        recorded_date: recordedDate,
        notes: notes.trim() || null
      });
      setSymptoms(prev => [newSym, ...prev]);
      setSymptomName('');
      setNotes('');
      setShowAddForm(false);
    } catch (err) {
      alert('Failed to record symptom: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (symptomId, newStatus) => {
    try {
      const updated = await updateSymptom(symptomId, { status: newStatus });
      setSymptoms(prev => prev.map(s => s.id === symptomId ? { ...s, status: newStatus } : s));
    } catch (err) {
      alert('Could not update symptom status: ' + err.message);
    }
  };

  const handleDelete = async (symptomId) => {
    if (!window.confirm('Delete this symptom record?')) return;
    try {
      await deleteSymptom(symptomId);
      setSymptoms(prev => prev.filter(s => s.id !== symptomId));
    } catch (err) {
      alert('Failed to delete symptom: ' + err.message);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="card text-center" style={{ padding: '3.5rem 2rem' }}>
        <Calendar size={48} className="text-primary" style={{ margin: '0 auto 1rem' }} />
        <h2>Sign In to Track Symptoms Over Time</h2>
        <p className="text-muted" style={{ maxWidth: '480px', margin: '0.5rem auto 1.5rem' }}>
          Log onset dates, severity changes, and attack frequencies to observe clinical patterns and provide longitudinal data for your physician.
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

  const activeCount = symptoms.filter(s => s.status === 'PRESENT' || s.status === 'WORSENED').length;
  const improvedCount = symptoms.filter(s => s.status === 'IMPROVED' || s.status === 'RESOLVED').length;

  return (
    <div className="tracker-page-container">
      <div className="page-header card">
        <div className="header-title-row">
          <div>
            <div className="badge badge-subtle">
              <Calendar size={14} />
              <span>LONGITUDINAL MONITORING</span>
            </div>
            <h1>Clinical Symptom Tracker & Timeline</h1>
            <p className="text-muted">
              Document symptom onset, intensity changes, and episodic attacks over time to support diagnostic workups.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowAddForm(!showAddForm)}
          >
            <PlusCircle size={16} />
            {showAddForm ? 'Cancel Entry' : 'Log New Symptom'}
          </button>
        </div>

        {/* Overview Stats */}
        <div className="metrics-grid" style={{ marginTop: '1.25rem' }}>
          <div className="metric-card">
            <span className="metric-label">Total Logged Entries</span>
            <span className="metric-value">{symptoms.length}</span>
          </div>
          <div className="metric-card">
            <span className="metric-label">Active / Persistent</span>
            <span className="metric-value text-amber">{activeCount}</span>
          </div>
          <div className="metric-card">
            <span className="metric-label">Improved / Resolved</span>
            <span className="metric-value text-emerald">{improvedCount}</span>
          </div>
        </div>
      </div>

      {/* Add Symptom Form Modal/Box */}
      {showAddForm && (
        <div className="card form-card-entry" style={{ marginBottom: '2rem' }}>
          <h3>Log Symptom Occurrence</h3>
          <p className="text-muted" style={{ marginBottom: '1.25rem' }}>
            Record a symptom manifestation with its observed progression and severity.
          </p>
          <form onSubmit={handleAddSymptom} className="symptom-entry-form">
            <div className="form-group">
              <label htmlFor="sym-name">Symptom Description or Phenotype Name *</label>
              <input
                id="sym-name"
                type="text"
                placeholder="e.g. Episodic swelling of hands and face, Muscle weakness"
                value={symptomName}
                onChange={(e) => setSymptomName(e.target.value)}
                required
              />
            </div>

            <div className="form-row-3">
              <div className="form-group">
                <label htmlFor="sym-status">Current Status</label>
                <select id="sym-status" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="PRESENT">Present (Active)</option>
                  <option value="WORSENED">Worsened</option>
                  <option value="IMPROVED">Improved</option>
                  <option value="RESOLVED">Resolved</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="sym-sev">Severity</label>
                <select id="sym-sev" value={severity} onChange={(e) => setSeverity(e.target.value)}>
                  <option value="MILD">Mild</option>
                  <option value="MODERATE">Moderate</option>
                  <option value="SEVERE">Severe</option>
                  <option value="UNKNOWN">Unspecified</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="sym-prog">Progression Type</label>
                <select id="sym-prog" value={progression} onChange={(e) => setProgression(e.target.value)}>
                  <option value="STABLE">Stable</option>
                  <option value="PROGRESSIVE">Progressive</option>
                  <option value="EPISODIC">Episodic / Attacks</option>
                  <option value="IMPROVING">Improving</option>
                </select>
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="sym-date">Date Observed</label>
                <input
                  id="sym-date"
                  type="date"
                  value={recordedDate}
                  onChange={(e) => setRecordedDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="sym-notes">Clinical Context / Triggers (Optional)</label>
                <input
                  id="sym-notes"
                  type="text"
                  placeholder="e.g. Occurs after physical exertion or cold exposure"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="form-actions-row">
              <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                {isSubmitting ? 'Recording...' : 'Save Symptom Entry'}
              </button>
              <button type="button" className="btn btn-outline" onClick={() => setShowAddForm(false)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Symptoms Timeline */}
      {isLoading ? (
        <div className="loading-card">
          <div className="loading-spinner" />
          <p>Loading your symptom records...</p>
        </div>
      ) : error ? (
        <div className="alert-box alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      ) : symptoms.length === 0 ? (
        <div className="card text-center" style={{ padding: '3.5rem 2rem' }}>
          <Activity size={40} className="text-muted" style={{ margin: '0 auto 1rem' }} />
          <h3>No Symptoms Tracked Yet</h3>
          <p className="text-muted" style={{ maxWidth: '420px', margin: '0.5rem auto 1.5rem' }}>
            Keeping a detailed timeline of your clinical symptoms helps your medical specialist identify attack intervals and diagnostic patterns.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowAddForm(true)}
          >
            <PlusCircle size={16} /> Log Your First Symptom
          </button>
        </div>
      ) : (
        <div className="timeline-container">
          {symptoms.map((sym) => {
            let statusPillClass = 'status-present';
            if (sym.status === 'RESOLVED') statusPillClass = 'status-resolved';
            else if (sym.status === 'IMPROVED') statusPillClass = 'status-improved';
            else if (sym.status === 'WORSENED') statusPillClass = 'status-worsened';

            return (
              <div key={sym.id} className="timeline-card card">
                <div className="timeline-badge-date">
                  <Clock size={14} />
                  <span>{sym.recorded_date}</span>
                </div>

                <div className="timeline-content">
                  <div className="timeline-header">
                    <div>
                      <h3>{sym.symptom_name}</h3>
                      {sym.hpo_term && (
                        <span className="hpo-subterm">Normalized: <strong>{sym.hpo_term}</strong> ({sym.hpo_id})</span>
                      )}
                    </div>
                    <span className={`status-pill ${statusPillClass}`}>{sym.status}</span>
                  </div>

                  <div className="timeline-meta-row">
                    <span><strong>Severity:</strong> {sym.severity}</span>
                    <span><strong>Progression:</strong> {sym.progression}</span>
                    {sym.notes && <span className="timeline-notes"><i>"{sym.notes}"</i></span>}
                  </div>

                  {/* Quick Status Adjustments */}
                  <div className="timeline-actions">
                    <span className="quick-update-label">Quick Update:</span>
                    <button
                      type="button"
                      className={`btn-tag ${sym.status === 'PRESENT' ? 'active' : ''}`}
                      onClick={() => handleStatusChange(sym.id, 'PRESENT')}
                    >
                      Active
                    </button>
                    <button
                      type="button"
                      className={`btn-tag ${sym.status === 'IMPROVED' ? 'active' : ''}`}
                      onClick={() => handleStatusChange(sym.id, 'IMPROVED')}
                    >
                      Improved
                    </button>
                    <button
                      type="button"
                      className={`btn-tag ${sym.status === 'WORSENED' ? 'active' : ''}`}
                      onClick={() => handleStatusChange(sym.id, 'WORSENED')}
                    >
                      Worsened
                    </button>
                    <button
                      type="button"
                      className={`btn-tag ${sym.status === 'RESOLVED' ? 'active' : ''}`}
                      onClick={() => handleStatusChange(sym.id, 'RESOLVED')}
                    >
                      Resolved
                    </button>
                    <button
                      type="button"
                      className="btn-delete-link"
                      onClick={() => handleDelete(sym.id)}
                      title="Delete entry"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
