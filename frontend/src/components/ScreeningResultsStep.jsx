import React, { useState } from 'react';
import { useScreening } from '../context/ScreeningContext';
import { CheckCircle, AlertTriangle, AlertCircle, ArrowRight, ArrowLeft, FileText, Layers, Stethoscope, ChevronRight, HelpCircle, Columns } from 'lucide-react';

export default function ScreeningResultsStep() {
  const { screeningResult, setCurrentStep, setCurrentView } = useScreening();
  const [showComparison, setShowComparison] = useState(false);

  if (!screeningResult) {
    return (
      <div className="card text-center padding-xl">
        <p>No screening result available.</p>
        <button className="btn btn-primary mt-md" onClick={() => setCurrentStep(2)}>
          Back to Symptom Description
        </button>
      </div>
    );
  }

  const { screening_status, status_message, status_reason, candidates, evidence_summary, patient_observations } = screeningResult;

  const isOutcomeA = screening_status === 'NO_SIGNIFICANT_RARE_DISEASE_PATTERN';
  const isOutcomeB = screening_status === 'INSUFFICIENT_EVIDENCE';
  const isOutcomeC = screening_status === 'POTENTIAL_RARE_DISEASE_PATTERN';

  const presentPhenotypes = (patient_observations || []).filter(o => o.status === 'PRESENT' || o.status === 'NORMALIZED');
  const absentPhenotypes = (patient_observations || []).filter(o => o.status === 'ABSENT');

  return (
    <div className="animate-fade-in" style={{ maxWidth: '960px', margin: '0 auto' }}>
      
      {/* 1. TOP: SCREENING STATUS HEADER (Part 9) */}
      {isOutcomeA && (
        <div className="status-card-green" style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: '#dcfce7', color: '#15803d', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <CheckCircle size={28} />
            </div>
            <div>
              <div className="badge badge-present" style={{ backgroundColor: '#bbf7d0', color: '#166534', marginBottom: '0.5rem' }}>
                🟢 Low Rare-Disease Signal
              </div>
              <h2 style={{ color: '#065f46', fontSize: '1.6rem', marginBottom: '0.5rem', fontWeight: 800 }}>
                No Significant Rare-Disease Pattern Detected
              </h2>
              <p style={{ color: '#047857', fontSize: '1rem', lineHeight: '1.6' }}>
                {status_message}
              </p>
            </div>
          </div>
        </div>
      )}

      {isOutcomeB && (
        <div className="status-card-amber" style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: '#fef3c7', color: '#b45309', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <AlertTriangle size={28} />
            </div>
            <div>
              <div className="badge" style={{ backgroundColor: '#fde68a', color: '#92400e', marginBottom: '0.5rem' }}>
                🟡 Ambiguous Signal / Partial Evidence
              </div>
              <h2 style={{ color: '#92400e', fontSize: '1.6rem', marginBottom: '0.5rem', fontWeight: 800 }}>
                Insufficient Evidence for Rare-Disease Screening
              </h2>
              <p style={{ color: '#b45309', fontSize: '1rem', lineHeight: '1.6' }}>
                {status_message}
              </p>
            </div>
          </div>
        </div>
      )}

      {isOutcomeC && (
        <div className="status-card-rose" style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: '#ffe4e6', color: '#be123c', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <AlertCircle size={28} />
            </div>
            <div>
              <div className="badge badge-absent" style={{ backgroundColor: '#fecdd3', color: '#9f1239', marginBottom: '0.5rem' }}>
                🔴 Multi-Phenotype Alignment Detected
              </div>
              <h2 style={{ color: '#9f1239', fontSize: '1.6rem', marginBottom: '0.5rem', fontWeight: 800 }}>
                Potential Rare-Disease Pattern Identified
              </h2>
              <p style={{ color: '#be123c', fontSize: '1rem', lineHeight: '1.6' }}>
                {status_message}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2. WHY THIS RESULT? Panel (Part 12) */}
      <div className="card" style={{ marginBottom: '2rem', padding: '1.5rem', backgroundColor: 'var(--color-bg-subtle)' }}>
        <h3 style={{ fontSize: '1.1rem', color: 'var(--color-primary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700 }}>
          <HelpCircle size={18} /> Why this result?
        </h3>
        <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)', lineHeight: '1.6', margin: 0 }}>
          {isOutcomeA && (status_reason || "Clinexa did not identify enough phenotype-specific evidence to prioritize a rare disease. The described symptoms represent common or nonspecific clinical features.")}
          {isOutcomeB && (status_reason || "Clinexa detected partial phenotype overlap, but the overall specificity and coverage ratio fall below the threshold required to prioritize a rare disease pattern.")}
          {isOutcomeC && (status_reason || "Clinexa identified a phenotype pattern with meaningful compatibility to known rare disease clinical profiles based on Information Content weighting.")}
        </p>
      </div>

      {/* 3. KEY FINDINGS (Part 9) */}
      <div className="card" style={{ marginBottom: '2rem', padding: '1.5rem' }}>
        <h3 style={{ fontSize: '1.1rem', color: 'var(--color-primary)', marginBottom: '0.75rem', fontWeight: 700 }}>
          Key Extracted Phenotypes ({presentPhenotypes.length})
        </h3>
        
        {presentPhenotypes.length === 0 ? (
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>No normalized present phenotypes.</p>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {presentPhenotypes.slice(0, 6).map((obs, idx) => (
              <span key={idx} className="badge badge-present" style={{ fontSize: '0.85rem', padding: '0.4rem 0.75rem' }}>
                {obs.hpo_term || obs.original_text} {obs.hpo_id ? `(${obs.hpo_id})` : ''} • IC: {obs.information_content?.toFixed(1) || '0.0'}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 4. EVIDENCE BREAKDOWN (Part 9) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        
        {/* SUPPORTING EVIDENCE */}
        <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 'var(--radius-md)', padding: '1.25rem' }}>
          <h4 style={{ color: '#166534', fontSize: '0.95rem', marginBottom: '0.5rem', fontWeight: 700 }}>
            ✓ Supporting Patient Phenotypes ({presentPhenotypes.length})
          </h4>
          <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.85rem', color: '#14532d', lineHeight: '1.5' }}>
            {presentPhenotypes.map((p, i) => (
              <li key={i}>{p.hpo_term || p.original_text} {p.hpo_id ? `[${p.hpo_id}]` : ''}</li>
            ))}
            {presentPhenotypes.length === 0 && <li>None detected</li>}
          </ul>
        </div>

        {/* CONTRADICTING / NEGATED EVIDENCE */}
        <div style={{ backgroundColor: '#fff1f2', border: '1px solid #fecdd3', borderRadius: 'var(--radius-md)', padding: '1.25rem' }}>
          <h4 style={{ color: '#9f1239', fontSize: '0.95rem', marginBottom: '0.5rem', fontWeight: 700 }}>
            ✕ Contradicting / Explicitly Absent ({absentPhenotypes.length})
          </h4>
          <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.85rem', color: '#7f1d1d', lineHeight: '1.5' }}>
            {absentPhenotypes.map((p, i) => (
              <li key={i}>Explicitly negated: {p.hpo_term || p.original_text}</li>
            ))}
            {absentPhenotypes.length === 0 && <li>None negated</li>}
          </ul>
        </div>

      </div>

      {/* 5. CANDIDATE DISEASES & CANDIDATE COMPARISON (Part 9 & Part 10) */}
      {candidates && candidates.length > 0 ? (
        <div style={{ marginBottom: '2.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.25rem', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 800 }}>
              <Layers size={20} />
              Candidate Rare Diseases ({candidates.length})
            </h3>

            {candidates.length > 1 && (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ fontSize: '0.85rem', padding: '0.4rem 0.85rem', gap: '0.35rem' }}
                onClick={() => setShowComparison(!showComparison)}
              >
                <Columns size={16} />
                {showComparison ? 'View List Cards' : 'Compare Candidate Diseases'}
              </button>
            )}
          </div>

          {/* CANDIDATE COMPARISON TABLE VIEW (Part 10) */}
          {showComparison ? (
            <div className="card" style={{ padding: '0', overflowX: 'auto', marginBottom: '1.5rem' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--color-bg-app)', borderBottom: '2px solid var(--color-border)' }}>
                    <th style={{ padding: '0.85rem 1rem' }}>Candidate Disease</th>
                    <th style={{ padding: '0.85rem 1rem' }}>Phenotype Compatibility</th>
                    <th style={{ padding: '0.85rem 1rem' }}>Supporting Findings</th>
                    <th style={{ padding: '0.85rem 1rem' }}>Contradicting Findings</th>
                    <th style={{ padding: '0.85rem 1rem' }}>Phenotype Coverage</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates.map((cand, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: 'var(--color-primary)' }}>
                        {cand.name}
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-light)', fontWeight: 400 }}>
                          {cand.disease_id}
                        </div>
                      </td>
                      <td style={{ padding: '0.85rem 1rem', fontWeight: 800, color: 'var(--color-secondary)' }}>
                        {cand.screening_score.toFixed(1)} pts
                      </td>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        {(cand.supporting_phenotypes || []).map(s => s.hpo_term).join(', ') || 'None'}
                      </td>
                      <td style={{ padding: '0.85rem 1rem', color: '#be123c' }}>
                        {(cand.contradicting_phenotypes || []).map(c => c.hpo_term).join(', ') || 'None'}
                      </td>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        {(cand.coverage * 100).toFixed(0)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            /* STANDARD CANDIDATE CARDS VIEW */
            candidates.map((cand, idx) => (
              <div key={cand.disease_id || idx} className="candidate-card" style={{ marginBottom: '1.25rem' }}>
                <div className="candidate-header">
                  <div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-light)' }}>
                      Rank #{idx + 1} • {cand.disease_id} {cand.omim_id ? `• OMIM:${cand.omim_id}` : ''}
                    </div>
                    <h4 className="candidate-title">{cand.name}</h4>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div className="candidate-score-pill">
                      Compatibility Score: {cand.screening_score.toFixed(1)}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-light)', marginTop: '4px' }}>
                      Coverage: {(cand.coverage * 100).toFixed(0)}% ({cand.matched_phenotype_count} phenotypes)
                    </div>
                  </div>
                </div>

                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '0.75rem', backgroundColor: 'var(--color-bg-subtle)', padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-sm)' }}>
                  <strong>Evidence Rationale:</strong> {cand.evidence_rationale}
                </p>

                {cand.supporting_phenotypes && cand.supporting_phenotypes.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                    {cand.supporting_phenotypes.map(sp => (
                      <span key={sp.hpo_id} className="badge badge-present" style={{ fontSize: '0.75rem' }}>
                        ✓ {sp.hpo_term} ({sp.hpo_id})
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      ) : null}

      {/* 6. Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--color-border)' }}>
        <button className="btn btn-secondary" onClick={() => setCurrentStep(2)}>
          <ArrowLeft size={18} />
          Modify Description
        </button>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-outline" onClick={() => setCurrentStep(6)}>
            Evidence Explorer
            <ChevronRight size={18} />
          </button>

          <button className="btn btn-primary" onClick={() => setCurrentView('report')}>
            <FileText size={18} />
            View Printable Clinician Report
          </button>
        </div>
      </div>
    </div>
  );
}
