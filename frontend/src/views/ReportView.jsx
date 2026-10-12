import React from 'react';
import { useScreening } from '../context/ScreeningContext';
import { Printer, ArrowLeft, Download, RefreshCw, ShieldCheck, Activity } from 'lucide-react';

export default function ReportView() {
  const { screeningResult, clinicalText, patientInfo, setCurrentView, resetScreening } = useScreening();

  const handlePrint = () => {
    window.print();
  };

  const handleStartNew = () => {
    resetScreening();
    setCurrentView('screening');
  };

  if (!screeningResult) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
        <h3>No active screening session report available.</h3>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Please complete a patient screening session first.</p>
        <button className="btn btn-primary" onClick={() => setCurrentView('screening')}>
          Start Patient Screening
        </button>
      </div>
    );
  }

  const { screening_status, status_message, candidates, evidence_summary, patient_observations, limitations, disclaimer } = screeningResult;

  return (
    <div className="animate-fade-in" style={{ maxWidth: '900px', margin: '0 auto' }}>
      
      {/* Top Action Bar (hidden when printing) */}
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <button className="btn btn-secondary" onClick={() => setCurrentView('screening')}>
          <ArrowLeft size={18} />
          Back to Interactive Screening
        </button>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-outline" onClick={handleStartNew}>
            <RefreshCw size={18} />
            Start New Screening
          </button>

          <button className="btn btn-primary" onClick={handlePrint}>
            <Printer size={18} />
            Print Report
          </button>
        </div>
      </div>

      {/* Printable Clinical Report Document Container */}
      <div 
        className="card" 
        style={{ 
          backgroundColor: '#ffffff', 
          border: '1px solid #cbd5e1', 
          borderRadius: 'var(--radius-lg)', 
          padding: '3rem 2.5rem',
          boxShadow: 'var(--shadow-lg)'
        }}
      >
        {/* Report Header */}
        <div style={{ borderBottom: '2px solid var(--color-primary)', paddingBottom: '1.5rem', marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-primary)', fontWeight: 800, fontSize: '1.5rem' }}>
              <Activity size={26} />
              CLINEXA
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              Rare-Disease Clinical Screening & Reasoning Report
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-light)', marginTop: '4px' }}>
              Document ID: CLN-REP-{Date.now().toString().slice(-8)} • Generated: {new Date().toLocaleString()}
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <span className="badge" style={{ backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', fontSize: '0.8rem', padding: '0.4rem 0.75rem' }}>
              RESEARCH PROTOTYPE
            </span>
          </div>
        </div>

        {/* 1. Patient Information */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1.1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
            1. Patient Demographics & Temporal Context
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', fontSize: '0.9rem', backgroundColor: 'var(--color-bg-app)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
            <div><strong>Patient Age:</strong> {patientInfo.age_years ? `${patientInfo.age_years} years` : 'Not specified'}</div>
            <div><strong>Biological Sex:</strong> {patientInfo.sex || 'Not specified'}</div>
            <div><strong>Age of Onset:</strong> {patientInfo.onset_age_years ? `${patientInfo.onset_age_years} years` : 'Not specified'}</div>
            <div><strong>Symptom Duration:</strong> {patientInfo.duration_months ? `${patientInfo.duration_months} months` : 'Not specified'}</div>
            <div style={{ gridColumn: '1 / -1' }}>
              <strong>Family History Notes:</strong> {patientInfo.family_history_notes || 'None reported'}
            </div>
          </div>
        </div>

        {/* 2. Patient Clinical Narrative */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1.1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
            2. Primary Patient Clinical Narrative
          </h3>
          <div style={{ fontSize: '0.95rem', fontStyle: 'italic', backgroundColor: 'var(--color-bg-subtle)', padding: '1rem', borderRadius: 'var(--radius-md)', borderLeft: '4px solid var(--color-primary)' }}>
            "{clinicalText}"
          </div>
        </div>

        {/* 3. Extracted HPO Observations */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1.1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
            3. Structured Clinical Observations (Phase 4 NLP & Phase 2 HPO)
          </h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', textAlign: 'left', backgroundColor: 'var(--color-bg-app)' }}>
                <th style={{ padding: '0.5rem' }}>Original Text</th>
                <th style={{ padding: '0.5rem' }}>HPO Concept Label</th>
                <th style={{ padding: '0.5rem' }}>HPO ID</th>
                <th style={{ padding: '0.5rem' }}>Clinical Status</th>
                <th style={{ padding: '0.5rem' }}>Specificity (IC)</th>
              </tr>
            </thead>
            <tbody>
              {patient_observations && patient_observations.map((obs, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '0.5rem' }}>"{obs.original_text}"</td>
                  <td style={{ padding: '0.5rem', fontWeight: 600 }}>{obs.hpo_term || 'Unresolved'}</td>
                  <td style={{ padding: '0.5rem' }}>{obs.hpo_id || 'N/A'}</td>
                  <td style={{ padding: '0.5rem' }}>{obs.status}</td>
                  <td style={{ padding: '0.5rem' }}>{obs.information_content ? obs.information_content.toFixed(1) : '0.0'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 4. Screening Outcome Decision */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1.1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
            4. Rare-Disease Screening Decision & Outcome
          </h3>
          <div style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-bg-subtle)' }}>
            <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--color-primary)', marginBottom: '0.35rem' }}>
              Screening Status: {screening_status}
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              {status_message}
            </p>
          </div>
        </div>

        {/* 5. Candidate Disease Ranking Table (if candidates exist) */}
        {candidates && candidates.length > 0 && (
          <div style={{ marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '1.1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
              5. Ranked Rare Disease Candidates (Phase 5 Engine)
            </h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)', textAlign: 'left', backgroundColor: 'var(--color-bg-app)' }}>
                  <th style={{ padding: '0.5rem' }}>Rank</th>
                  <th style={{ padding: '0.5rem' }}>Disease Name</th>
                  <th style={{ padding: '0.5rem' }}>OrphaCode</th>
                  <th style={{ padding: '0.5rem' }}>Compatibility Score</th>
                  <th style={{ padding: '0.5rem' }}>Phenotype Coverage</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((c, idx) => (
                  <tr key={c.disease_id || idx} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '0.5rem', fontWeight: 700 }}>#{idx + 1}</td>
                    <td style={{ padding: '0.5rem', fontWeight: 600, color: 'var(--color-primary)' }}>{c.name}</td>
                    <td style={{ padding: '0.5rem' }}>{c.disease_id}</td>
                    <td style={{ padding: '0.5rem', fontWeight: 700 }}>{c.screening_score.toFixed(1)}</td>
                    <td style={{ padding: '0.5rem' }}>{(c.coverage * 100).toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 6. Medical Disclaimer & Limitations */}
        <div style={{ borderTop: '2px solid var(--color-border)', paddingTop: '1.5rem', marginTop: '2rem', fontSize: '0.8rem', color: 'var(--text-light)' }}>
          <div style={{ fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.25rem' }}>
            Clinical Screening Disclaimer & Limitations:
          </div>
          <p style={{ marginBottom: '0.5rem' }}>
            {disclaimer}
          </p>
          <ul style={{ paddingLeft: '1.25rem' }}>
            {limitations && limitations.map((lim, i) => (
              <li key={i}>{lim}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
