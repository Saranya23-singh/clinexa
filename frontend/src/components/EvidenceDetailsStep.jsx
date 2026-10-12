import React, { useState } from 'react';
import { useScreening } from '../context/ScreeningContext';
import { Layers, ArrowLeft, ChevronDown, ChevronUp, FileText, Sparkles, Tag, Check, X, Users, Clock, GitCommit, ArrowRight } from 'lucide-react';

export default function EvidenceDetailsStep() {
  const { screeningResult, setCurrentStep, setCurrentView } = useScreening();
  const [selectedObs, setSelectedObs] = useState(null);

  if (!screeningResult) return null;

  const { patient_observations, candidates, screening_status } = screeningResult;

  return (
    <div className="animate-fade-in" style={{ maxWidth: '960px', margin: '0 auto' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.6rem', color: 'var(--color-primary)', fontWeight: 800 }}>
            Phenotype Evidence Explorer
          </h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            Trace the full intelligence path from patient language to standardized phenotype evidence and screening result.
          </p>
        </div>
        <button className="btn btn-secondary" onClick={() => setCurrentStep(5)}>
          <ArrowLeft size={16} />
          Back to Results
        </button>
      </div>

      {/* 1. VISUAL EVIDENCE GRAPH / TRACE (Part 11 Requirement) */}
      <div className="card" style={{ marginBottom: '2rem', padding: '1.75rem' }}>
        <h3 style={{ fontSize: '1.2rem', color: 'var(--color-primary)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}>
          <GitCommit size={20} /> Phenotype Reasoning Graph
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {(patient_observations || []).map((obs, idx) => {
            const matchedCand = candidates && candidates.length > 0 ? candidates[0] : null;
            const isSupporting = matchedCand && (matchedCand.supporting_phenotypes || []).some(sp => sp.hpo_id === obs.hpo_id);
            const isContradicting = matchedCand && (matchedCand.contradicting_phenotypes || []).some(cp => cp.hpo_id === obs.hpo_id);

            return (
              <div key={idx} style={{ backgroundColor: 'var(--color-bg-app)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1.25rem' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.75rem', fontSize: '0.9rem' }}>
                  
                  {/* Step 1: Patient Statement */}
                  <div style={{ backgroundColor: 'white', border: '1px solid var(--color-border)', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 700, color: 'var(--color-primary)' }}>
                    "{obs.original_text}"
                  </div>

                  <ArrowRight size={16} style={{ color: 'var(--text-light)' }} />

                  {/* Step 2: Extracted Phenotype & HPO Concept */}
                  <div style={{ backgroundColor: 'white', border: '1px solid var(--color-border)', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontWeight: 700, color: 'var(--color-secondary)' }}>
                      {obs.hpo_term || 'Unresolved'}
                    </div>
                    {obs.hpo_id && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>
                        HPO: {obs.hpo_id}
                      </div>
                    )}
                  </div>

                  <ArrowRight size={16} style={{ color: 'var(--text-light)' }} />

                  {/* Step 3: Assertion Status & Association */}
                  <div style={{ backgroundColor: 'white', border: '1px solid var(--color-border)', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                      Status: {obs.status}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>
                      Specificity IC: {obs.information_content?.toFixed(1) || '0.0'}
                    </div>
                  </div>

                  <ArrowRight size={16} style={{ color: 'var(--text-light)' }} />

                  {/* Step 4: Evidence Contribution */}
                  <div>
                    {isSupporting && (
                      <span className="badge badge-present" style={{ fontSize: '0.8rem' }}>
                        ✓ Contributes Supporting Evidence
                      </span>
                    )}
                    {isContradicting && (
                      <span className="badge badge-absent" style={{ fontSize: '0.8rem' }}>
                        ✕ Explicit Contradiction Penalty
                      </span>
                    )}
                    {!isSupporting && !isContradicting && (
                      <span className="badge" style={{ fontSize: '0.8rem', backgroundColor: '#e2e8f0', color: '#475569' }}>
                        Nonspecific Feature
                      </span>
                    )}
                  </div>

                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Structured Phenotypes Table */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <h3 style={{ fontSize: '1.15rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}>
          <Layers size={18} />
          Detailed HPO Mappings ({patient_observations.length})
        </h3>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--color-border)', textAlign: 'left', backgroundColor: 'var(--color-bg-app)' }}>
                <th style={{ padding: '0.75rem 0.5rem' }}>Original Phrase</th>
                <th style={{ padding: '0.75rem 0.5rem' }}>HPO Concept</th>
                <th style={{ padding: '0.75rem 0.5rem' }}>Assertion</th>
                <th style={{ padding: '0.75rem 0.5rem' }}>Information Content</th>
                <th style={{ padding: '0.75rem 0.5rem' }}>Specificity Category</th>
              </tr>
            </thead>
            <tbody>
              {patient_observations.map((obs, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '0.75rem 0.5rem', fontWeight: 600 }}>"{obs.original_text}"</td>
                  <td style={{ padding: '0.75rem 0.5rem', color: 'var(--color-primary)', fontWeight: 700 }}>
                    {obs.hpo_term ? `${obs.hpo_term} (${obs.hpo_id})` : 'Unresolved'}
                  </td>
                  <td style={{ padding: '0.75rem 0.5rem' }}>
                    <span className={`badge ${obs.status === 'ABSENT' ? 'badge-absent' : 'badge-present'}`}>
                      {obs.status}
                    </span>
                  </td>
                  <td style={{ padding: '0.75rem 0.5rem', fontWeight: 700 }}>
                    {obs.information_content?.toFixed(2) || '0.00'}
                  </td>
                  <td style={{ padding: '0.75rem 0.5rem' }}>
                    {obs.specificity_category || 'COMMON_NONSPECIFIC'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button className="btn btn-secondary" onClick={() => setCurrentStep(5)}>
          <ArrowLeft size={16} />
          Back to Results
        </button>

        <button className="btn btn-primary" onClick={() => setCurrentView('report')}>
          <FileText size={16} />
          View Printable Clinician Report
        </button>
      </div>
    </div>
  );
}
