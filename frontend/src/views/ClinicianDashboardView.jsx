import React from 'react';
import { useScreening } from '../context/ScreeningContext';
import { UserCheck, ShieldAlert, Activity, FileText, Search, AlertCircle, ArrowRight } from 'lucide-react';

export default function ClinicianDashboardView() {
  const { historySessions, setCurrentView, setScreeningResult, setClinicalText, setPatientInfo, setCurrentStep } = useScreening();

  const getStatusBadge = (status) => {
    switch (status) {
      case 'NO_SIGNIFICANT_RARE_DISEASE_PATTERN':
        return <span className="badge badge-present" style={{ backgroundColor: '#dcfce7', color: '#166534' }}>🟢 Common / Low Risk</span>;
      case 'INSUFFICIENT_EVIDENCE':
        return <span className="badge" style={{ backgroundColor: '#fde68a', color: '#92400e' }}>🟡 Insufficient Data</span>;
      case 'POTENTIAL_RARE_DISEASE_PATTERN':
        return <span className="badge badge-absent" style={{ backgroundColor: '#fecdd3', color: '#9f1239' }}>🔴 Rare Pattern Alert</span>;
      default:
        return <span className="badge badge-unresolved">{status}</span>;
    }
  };

  const loadSession = (session) => {
    if (session.resultPayload) {
      setScreeningResult(session.resultPayload);
      setClinicalText(session.narrative || '');
      setPatientInfo({ age_years: session.age, sex: session.sex });
      setCurrentView('screening');
      setCurrentStep(4);
    }
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '1050px', margin: '0 auto' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <div className="badge" style={{ backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', marginBottom: '0.5rem' }}>
            DEMO CLINICIAN REVIEW DASHBOARD
          </div>
          <h2 style={{ fontSize: '1.75rem', color: 'var(--color-primary)' }}>
            Clinical Screening Triage & Case Review
          </h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            Review past patient screening sessions, phenotype extraction summaries, and screening outcome flags.
          </p>
        </div>

        <button className="btn btn-primary" onClick={() => setCurrentView('screening')}>
          + New Patient Screening
        </button>
      </div>

      {/* Triage Summary Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-light)', textTransform: 'uppercase', fontWeight: 600 }}>Total Screenings Evaluated</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-primary)', marginTop: '0.25rem' }}>
            {historySessions.length}
          </div>
        </div>

        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-light)', textTransform: 'uppercase', fontWeight: 600 }}>Rare Pattern Flags (Red)</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#e11d48', marginTop: '0.25rem' }}>
            {historySessions.filter(s => s.status === 'POTENTIAL_RARE_DISEASE_PATTERN').length}
          </div>
        </div>

        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-light)', textTransform: 'uppercase', fontWeight: 600 }}>Nonspecific Rejections (Green)</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#16a34a', marginTop: '0.25rem' }}>
            {historySessions.filter(s => s.status === 'NO_SIGNIFICANT_RARE_DISEASE_PATTERN').length}
          </div>
        </div>
      </div>

      {/* Screening History Table */}
      <div className="card">
        <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Activity size={18} />
          Screening Log & Reviewer Queue
        </h3>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--color-border)', textAlign: 'left', backgroundColor: 'var(--color-bg-app)' }}>
                <th style={{ padding: '0.75rem' }}>Screening ID</th>
                <th style={{ padding: '0.75rem' }}>Date / Time</th>
                <th style={{ padding: '0.75rem' }}>Patient Context</th>
                <th style={{ padding: '0.75rem' }}>Screening Status</th>
                <th style={{ padding: '0.75rem' }}>Top Rare Candidate</th>
                <th style={{ padding: '0.75rem' }}>Triage Flag</th>
                <th style={{ padding: '0.75rem' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {historySessions.map(session => (
                <tr key={session.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '0.75rem', fontWeight: 700, color: 'var(--color-primary)' }}>
                    {session.id}
                  </td>
                  <td style={{ padding: '0.75rem', color: 'var(--text-light)' }}>
                    {session.date}
                  </td>
                  <td style={{ padding: '0.75rem' }}>
                    {session.age}y, {session.sex}
                  </td>
                  <td style={{ padding: '0.75rem' }}>
                    {getStatusBadge(session.status)}
                  </td>
                  <td style={{ padding: '0.75rem', fontWeight: 600 }}>
                    {session.topCandidate}
                  </td>
                  <td style={{ padding: '0.75rem' }}>
                    {session.status === 'POTENTIAL_RARE_DISEASE_PATTERN' ? (
                      <span style={{ color: '#be123c', fontWeight: 700, fontSize: '0.8rem' }}>⚠️ Review Recommended</span>
                    ) : (
                      <span style={{ color: 'var(--text-light)', fontSize: '0.8rem' }}>Standard Workflow</span>
                    )}
                  </td>
                  <td style={{ padding: '0.75rem' }}>
                    {session.resultPayload ? (
                      <button 
                        className="btn btn-secondary" 
                        style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
                        onClick={() => loadSession(session)}
                      >
                        Inspect Payload
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>Archived</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
