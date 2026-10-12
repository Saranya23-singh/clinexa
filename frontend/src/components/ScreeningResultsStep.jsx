import React, { useState } from 'react';
import { useScreening } from '../context/ScreeningContext';
import { downloadReportPdf } from '../api/clinexaApi';
import {
  CheckCircle,
  AlertTriangle,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  FileText,
  Layers,
  Stethoscope,
  ChevronRight,
  HelpCircle,
  Columns,
  Download,
  LayoutDashboard,
  History,
  PlusCircle,
  ShieldAlert,
  Clock,
  HeartHandshake,
  Info,
  Copy,
  Check,
  BookOpen,
  CalendarCheck,
  HelpCircle as QuestionIcon
} from 'lucide-react';

export default function ScreeningResultsStep() {
  const {
    screeningResult,
    activeSessionId,
    setCurrentStep,
    setCurrentView,
    resetScreening
  } = useScreening();
  
  const [showComparison, setShowComparison] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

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

  const {
    screening_status,
    status_message,
    status_reason,
    candidates,
    common_differentials,
    doctor_preparation,
    evidence_summary,
    patient_observations
  } = screeningResult;

  const isOutcomeA = screening_status === 'NO_SIGNIFICANT_RARE_DISEASE_PATTERN';
  const isOutcomeB = screening_status === 'INSUFFICIENT_EVIDENCE';
  const isOutcomeC = screening_status === 'POTENTIAL_RARE_DISEASE_PATTERN';

  const presentPhenotypes = (patient_observations || []).filter(
    o => o.status === 'PRESENT' || o.status === 'NORMALIZED'
  );
  const absentPhenotypes = (patient_observations || []).filter(
    o => o.status === 'ABSENT'
  );

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    try {
      const idToDownload = activeSessionId || 'CLX-001';
      await downloadReportPdf(idToDownload);
    } catch (err) {
      alert('Could not download PDF report: ' + err.message);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleStartNew = () => {
    resetScreening();
    setCurrentStep(1);
  };

  const copyDoctorSummary = () => {
    if (!doctor_preparation) return;
    const textToCopy = `CLINEXA CLINICAL PREPARATION SUMMARY
---------------------------------------------
SYMPTOM SUMMARY:
${doctor_preparation.symptom_summary || 'N/A'}

KEY HISTORY POINTS:
${(doctor_preparation.key_history_points || []).map(p => '• ' + p).join('\n')}

QUESTIONS TO ASK MY DOCTOR:
${(doctor_preparation.questions_for_doctor || []).map(q => '• ' + q).join('\n')}

INFORMATION CURRENTLY MISSING / UNASSESSED:
${(doctor_preparation.missing_information || []).map(m => '• ' + m).join('\n')}

SAFETY NOTICE:
This summary was organized by Clinexa for educational preparation. Not a formal diagnosis.`;

    navigator.clipboard.writeText(textToCopy);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 3000);
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '1000px', margin: '0 auto' }}>
      
      {/* 1. TOP: SCREENING SUMMARY HEADER */}
      {isOutcomeA && (
        <div className="status-card-green" style={{ marginBottom: '1.75rem' }}>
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
        <div className="status-card-amber" style={{ marginBottom: '1.75rem' }}>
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
        <div className="status-card-rose" style={{ marginBottom: '1.75rem' }}>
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

      {/* QUICK ACTIONS BAR */}
      <div className="card" style={{ padding: '1rem 1.5rem', marginBottom: '1.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', backgroundColor: '#ffffff', border: '1px solid var(--color-border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          <Clock size={16} />
          <span>Session Evaluated &amp; Persisted</span>
          {activeSessionId && <span className="session-id-tag">{activeSessionId}</span>}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleDownloadPdf}
            disabled={isDownloadingPdf}
          >
            <Download size={15} />
            {isDownloadingPdf ? 'Generating PDF...' : 'Download Official PDF Report'}
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setCurrentView('dashboard')}
          >
            <LayoutDashboard size={15} />
            My Dashboard
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setCurrentView('history')}
          >
            <History size={15} />
            Screening History
          </button>
        </div>
      </div>

      {/* RATIONALE & EXTRACTED EVIDENCE STRIP */}
      <div className="card" style={{ marginBottom: '2rem', padding: '1.5rem', backgroundColor: 'var(--color-bg-subtle)' }}>
        <h3 style={{ fontSize: '1.05rem', color: 'var(--color-primary)', marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700 }}>
          <HelpCircle size={18} /> Clinical Pattern Assessment
        </h3>
        <p style={{ fontSize: '0.925rem', color: 'var(--text-muted)', lineHeight: '1.5', margin: '0 0 0.85rem 0' }}>
          {status_reason || (isOutcomeA 
            ? "Clinexa did not identify enough phenotype-specific evidence to prioritize a rare disease. The described symptoms represent common or nonspecific clinical features."
            : isOutcomeB
            ? "Partial phenotype overlap was detected, but overall specificity and coverage fall below the threshold required for rare disease prioritization."
            : "Multi-phenotype alignment detected against rare disease disease profiles based on Information Content weighting.")}
        </p>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(0,0,0,0.06)', paddingTop: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-primary)' }}>
              Normalized Phenotypes ({presentPhenotypes.length}):
            </span>
            {presentPhenotypes.slice(0, 6).map((obs, idx) => (
              <span key={idx} className="badge badge-present" style={{ fontSize: '0.75rem' }}>
                {obs.hpo_term || obs.original_text} {obs.hpo_id ? `(${obs.hpo_id})` : ''}
              </span>
            ))}
            {presentPhenotypes.length > 6 && (
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>+{presentPhenotypes.length - 6} more</span>
            )}
          </div>
          <button
            type="button"
            className="btn btn-text btn-sm"
            style={{ fontSize: '0.8rem' }}
            onClick={() => setCurrentStep(7)}
          >
            Evidence Explorer →
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. SECTION: COMMON DIFFERENTIAL CONSIDERATIONS (Part 4.A Requirement)      */}
      {/* ========================================================================= */}
      <div style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
          <div>
            <div className="badge" style={{ backgroundColor: '#e0f2fe', color: '#0369a1', marginBottom: '0.35rem', fontWeight: 700, fontSize: '0.75rem' }}>
              Distinct Clinical Tier
            </div>
            <h3 style={{ fontSize: '1.35rem', color: 'var(--color-primary)', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Stethoscope size={22} className="text-secondary" />
              Common Conditions &amp; General Differential Considerations
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', margin: '0.25rem 0 0 0' }}>
              Plausible general explanations evaluated independently from the rare-disease engine against peer-reviewed clinical guidelines.
            </p>
          </div>
        </div>

        {common_differentials && common_differentials.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {common_differentials.map((diff, idx) => (
              <div
                key={diff.condition_id || idx}
                className="card"
                style={{
                  padding: '1.5rem',
                  border: '1px solid var(--color-border)',
                  borderLeft: '4px solid var(--color-secondary)',
                  backgroundColor: '#ffffff'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      {diff.category || 'General Differential'}
                    </span>
                    <h4 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-primary)', margin: '0.15rem 0 0 0' }}>
                      {diff.name}
                    </h4>
                  </div>
                  {diff.source_reference && (
                    <span style={{ fontSize: '0.75rem', color: '#475569', backgroundColor: '#f1f5f9', padding: '0.25rem 0.5rem', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <BookOpen size={12} /> {diff.source_reference}
                    </span>
                  )}
                </div>

                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: '1.5', marginBottom: '0.75rem' }}>
                  {diff.plain_description}
                </p>

                <div style={{ backgroundColor: '#f8fafc', padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)', marginBottom: '0.85rem', fontSize: '0.85rem', color: '#334155' }}>
                  <strong>Why relevant:</strong> {diff.relevance_rationale}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem', marginBottom: '0.85rem' }}>
                  {/* Supporting findings */}
                  <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #dcfce7', padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: '0.775rem', fontWeight: 700, color: '#166534', marginBottom: '0.3rem' }}>
                      ✓ Supporting Findings:
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                      {diff.supporting_findings && diff.supporting_findings.length > 0 ? (
                        diff.supporting_findings.map((f, i) => (
                          <span key={i} className="badge badge-present" style={{ fontSize: '0.725rem' }}>
                            {f}
                          </span>
                        ))
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: '#15803d' }}>General symptom overlap</span>
                      )}
                    </div>
                  </div>

                  {/* Missing findings */}
                  <div style={{ backgroundColor: '#fffbeb', border: '1px solid #fef3c7', padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: '0.775rem', fontWeight: 700, color: '#92400e', marginBottom: '0.3rem' }}>
                      ⚠ Missing or Incomplete Details:
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                      {diff.missing_or_contradictory_findings && diff.missing_or_contradictory_findings.length > 0 ? (
                        diff.missing_or_contradictory_findings.map((m, i) => (
                          <span key={i} style={{ fontSize: '0.725rem', backgroundColor: '#fef08a', color: '#854d0e', padding: '0.2rem 0.45rem', borderRadius: '4px' }}>
                            {m}
                          </span>
                        ))
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: '#b45309' }}>Standard clinical workup needed</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Suggested evaluation */}
                {diff.suggested_evaluation && (
                  <div style={{ fontSize: '0.825rem', color: '#0369a1', backgroundColor: '#f0f9ff', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-sm)' }}>
                    <strong>Suggested clinical follow-up:</strong> {diff.suggested_evaluation}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="card" style={{ padding: '1.25rem', backgroundColor: '#f8fafc', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            No specific common differentials triggered based on current symptom pattern. Clinical evaluation with a primary physician remains recommended.
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 3. SECTION: RARE-DISEASE SCREENING CANDIDATES (Part 4.B Requirement)       */}
      {/* ========================================================================= */}
      <div style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <div className="badge" style={{ backgroundColor: '#fae8ff', color: '#86198f', marginBottom: '0.35rem', fontWeight: 700, fontSize: '0.75rem' }}>
              Orphanet &amp; HPO Reasoning Engine
            </div>
            <h3 style={{ fontSize: '1.35rem', color: 'var(--color-primary)', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Layers size={22} />
              Rare-Disease Screening Candidates ({candidates ? candidates.length : 0})
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', margin: '0.25rem 0 0 0' }}>
              Ranked via Information Content (IC) weighted phenotype compatibility against Orphanet knowledge base.
            </p>
          </div>

          {candidates && candidates.length > 1 && (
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

        {candidates && candidates.length > 0 ? (
          showComparison ? (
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
          )
        ) : (
          <div className="card" style={{ padding: '1.5rem', backgroundColor: '#f8fafc', color: 'var(--text-muted)', fontSize: '0.925rem' }}>
            No rare diseases prioritized above threshold. Symptoms are consistent with nonspecific or common clinical presentations.
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 4. SECTION: PREPARE FOR YOUR DOCTOR (Part 4.C / Part 5 Requirement)        */}
      {/* ========================================================================= */}
      <div className="card" style={{ marginBottom: '2.5rem', padding: '1.75rem', border: '1px solid #93c5fd', backgroundColor: '#f0f9ff' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{ backgroundColor: '#0284c7', color: 'white', padding: '0.5rem', borderRadius: 'var(--radius-sm)' }}>
              <CalendarCheck size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-primary)', margin: 0 }}>
                Prepare for Your Doctor Consultation
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                Structured clinical appointment summary and personalized questions generated from your screening
              </p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ backgroundColor: 'white' }}
            onClick={copyDoctorSummary}
          >
            {copiedSummary ? (
              <><Check size={14} style={{ color: '#059669' }} /> Copied to Clipboard!</>
            ) : (
              <><Copy size={14} /> Copy Appointment Brief</>
            )}
          </button>
        </div>

        {doctor_preparation ? (
          <div>
            {/* Symptom Summary */}
            <div style={{ backgroundColor: 'white', padding: '1rem 1.25rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', border: '1px solid #e2e8f0' }}>
              <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--color-primary)', marginBottom: '0.4rem' }}>
                Executive Symptom Summary:
              </h4>
              <p style={{ fontSize: '0.9rem', color: '#334155', lineHeight: '1.6', margin: 0 }}>
                {doctor_preparation.symptom_summary}
              </p>
            </div>

            {/* Key History Points & Questions to ask */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
              {/* History Points */}
              <div style={{ backgroundColor: 'white', padding: '1rem 1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid #e2e8f0' }}>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-primary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <FileText size={15} /> Clinical Context to Mention:
                </h4>
                <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.85rem', color: '#475569', lineHeight: '1.5' }}>
                  {(doctor_preparation.key_history_points || []).map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </div>

              {/* Questions for Doctor */}
              <div style={{ backgroundColor: 'white', padding: '1rem 1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid #e2e8f0' }}>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-primary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <QuestionIcon size={15} /> Suggested Questions to Ask:
                </h4>
                <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.85rem', color: '#475569', lineHeight: '1.5' }}>
                  {(doctor_preparation.questions_for_doctor || []).map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Missing Information Note */}
            {doctor_preparation.missing_information && doctor_preparation.missing_information.length > 0 && (
              <div style={{ backgroundColor: '#fefce8', border: '1px solid #fef08a', padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)', fontSize: '0.825rem', color: '#854d0e' }}>
                <strong>Information still missing / unassessed:</strong> {doctor_preparation.missing_information.join('; ')}.
              </div>
            )}
          </div>
        ) : (
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            Consultation preparation details will be compiled automatically with full symptom data.
          </p>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 5. SECTION: PRECAUTIONS & RECOMMENDED NEXT STEPS                          */}
      {/* ========================================================================= */}
      <div className="card" style={{ marginBottom: '2.5rem', padding: '1.75rem', borderLeft: '4px solid var(--color-secondary)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <HeartHandshake size={22} className="text-secondary" />
          <h3 style={{ margin: 0, color: 'var(--color-primary)', fontSize: '1.2rem', fontWeight: 800 }}>
            Precautions and Recommended Next Steps
          </h3>
        </div>

        <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)', lineHeight: '1.6', marginBottom: '1.5rem' }}>
          This screening is intended to guide conversations with your clinical healthcare provider. The following evidence-grounded steps can help you prepare for a comprehensive medical evaluation:
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
          
          <div style={{ backgroundColor: 'var(--color-bg-app)', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
            <h4 style={{ fontSize: '0.95rem', color: 'var(--color-primary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Stethoscope size={16} /> 1. Medical Specialist Discussion
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5', margin: 0 }}>
              Schedule an in-person consultation with your primary physician or relevant specialist (neurologist, rheumatologist, or geneticist depending on pattern).
            </p>
          </div>

          <div style={{ backgroundColor: 'var(--color-bg-app)', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
            <h4 style={{ fontSize: '0.95rem', color: 'var(--color-primary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <FileText size={16} /> 2. Records to Bring
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5', margin: 0 }}>
              Collate prior laboratory bloodwork, metabolic panels, imaging reports (MRI/CT), electrophysiological studies (EMG/EEG), and family health history notes.
            </p>
          </div>

          <div style={{ backgroundColor: '#fff7ed', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid #ffedd5' }}>
            <h4 style={{ fontSize: '0.95rem', color: '#9a3412', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <ShieldAlert size={16} /> 3. Urgent Red Flag Symptoms
            </h4>
            <p style={{ fontSize: '0.85rem', color: '#9a3412', lineHeight: '1.5', margin: 0 }}>
              Seek immediate emergency medical care if you experience acute neurological deficits, sudden severe 'thunderclap' headache, acute chest pain, or breathing compromise.
            </p>
          </div>

        </div>

        <div style={{ backgroundColor: 'var(--color-bg-subtle)', padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', color: 'var(--text-light)', borderLeft: '3px solid var(--color-primary)' }}>
          <strong>Academic Provenance:</strong> Phenotype mapping is grounded in the Human Phenotype Ontology (HPO, 2026 release) and Orphanet Clinical Knowledge Base. Candidate ranking scores reflect phenotype Information Content (IC) overlap, not calibrated diagnostic probabilities.
        </div>
      </div>

      {/* 6. BOTTOM ACTION BAR */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--color-border)', flexWrap: 'wrap', gap: '1rem' }}>
        <button className="btn btn-secondary" onClick={() => setCurrentStep(2)}>
          <ArrowLeft size={18} />
          Modify Description
        </button>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button className="btn btn-outline" onClick={handleStartNew}>
            <PlusCircle size={17} />
            Start New Screening
          </button>

          <button className="btn btn-outline" onClick={() => setCurrentStep(7)}>
            Evidence Explorer
            <ChevronRight size={18} />
          </button>

          <button className="btn btn-primary" onClick={() => setCurrentView('report')}>
            <FileText size={18} />
            Printable Clinician Report
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleDownloadPdf}
            disabled={isDownloadingPdf}
          >
            <Download size={18} />
            {isDownloadingPdf ? 'Generating...' : 'Download Official PDF'}
          </button>
        </div>
      </div>
    </div>
  );
}
