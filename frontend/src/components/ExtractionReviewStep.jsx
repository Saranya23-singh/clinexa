import React from 'react';
import { useScreening } from '../context/ScreeningContext';
import { CheckCircle2, XCircle, HelpCircle, ArrowLeft, ArrowRight, Clock, Info, AlertTriangle, Sparkles, Tag, FileText } from 'lucide-react';

export default function ExtractionReviewStep() {
  const { 
    nlpResult, 
    patientInfo, 
    clinicalText, 
    setCurrentStep, 
    runScreening, 
    isAnalyzing 
  } = useScreening();

  if (!nlpResult) {
    return (
      <div className="card text-center animate-fade-in" style={{ maxWidth: '720px', margin: '2rem auto', padding: '3rem 2rem' }}>
        <FileText size={48} className="text-muted" style={{ margin: '0 auto 1rem' }} />
        <h3 style={{ fontSize: '1.4rem', color: 'var(--color-primary)', fontWeight: 700, marginBottom: '0.5rem' }}>
          No Extraction Results Available
        </h3>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', maxWidth: '480px', margin: '0 auto 1.5rem' }}>
          Please enter your clinical symptom narrative to extract standardized clinical observations.
        </p>
        <button className="btn btn-primary" onClick={() => setCurrentStep(2)}>
          <ArrowLeft size={16} /> Enter Clinical Narrative
        </button>
      </div>
    );
  }

  const observations = Array.isArray(nlpResult.observations) ? nlpResult.observations : [];
  const patient_context = (nlpResult.patient_context && typeof nlpResult.patient_context === 'object') 
    ? nlpResult.patient_context 
    : {};

  const presentObs = observations.filter(o => o.status === 'PRESENT' || o.status === 'NORMALIZED');
  const absentObs = observations.filter(o => o.status === 'ABSENT');
  const historicalObs = observations.filter(o => o.status === 'HISTORICAL');
  const familyObs = observations.filter(o => o.status === 'FAMILY_HISTORY');
  const unresolvedPhrases = Array.isArray(nlpResult.unresolved_phrases) ? nlpResult.unresolved_phrases : [];

  // Identify Missing Information Gaps (Part 8)
  const missingGaps = [];
  if (!patient_context.family_history && !patientInfo?.family_history && familyObs.length === 0) {
    missingGaps.push("Family history was not provided.");
  }
  if (!patient_context.onset_age && !patientInfo?.onset_age) {
    missingGaps.push("Age of onset was not provided.");
  }
  if (!patient_context.progression && !patientInfo?.progression && !observations.some(o => o.progression && o.progression !== 'UNKNOWN')) {
    missingGaps.push("Progression pattern (stable vs. worsening) was not specified.");
  }
  if (!patient_context.duration_months && !patientInfo?.duration_months && !observations.some(o => o.duration_months)) {
    missingGaps.push("Symptom duration was not specified.");
  }

  // Extract Temporal Timeline Data (Part 7)
  const timelineEvents = [];
  observations.forEach(o => {
    if (o.temporal_expression || o.duration_months || o.onset_age) {
      const timeLabel = o.temporal_expression || (o.duration_months ? `${o.duration_months} months ago` : `Onset age ${o.onset_age}`);
      timelineEvents.push({
        time: timeLabel,
        phrase: o.hpo_term || o.original_text,
        status: o.status
      });
    }
  });

  const hasAnyFindings = observations.length > 0;

  return (
    <div className="card animate-fade-in" style={{ maxWidth: '920px', margin: '0 auto', padding: '2.25rem' }}>
      {/* Step Header */}
      <div style={{ marginBottom: '1.75rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '1.25rem' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', padding: '0.25rem 0.75rem', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.5rem' }}>
          <Sparkles size={14} /> PHASE 4 NLP EXTRACTION REVIEW
        </div>
        <h2 style={{ fontSize: '1.75rem', color: 'var(--color-primary)', fontWeight: 800, marginBottom: '0.25rem' }}>
          Here's what Clinexa understood
        </h2>
        <p style={{ fontSize: '0.925rem', color: 'var(--text-muted)' }}>
          Review extracted clinical findings, explicit negations, and phenotype mappings before running rare-disease screening.
        </p>
      </div>

      {/* Legitimate Empty State: Extraction succeeded but 0 phenotype terms detected */}
      {!hasAnyFindings && (
        <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 'var(--radius-md)', padding: '2rem', textAlign: 'center', marginBottom: '2rem' }}>
          <AlertTriangle size={36} style={{ color: '#d97706', margin: '0 auto 0.75rem' }} />
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--color-primary)', marginBottom: '0.5rem' }}>
            No Standard Clinical Phenotypes Detected
          </h3>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', maxWidth: '520px', margin: '0 auto 1.25rem' }}>
            The narrative was analyzed, but no known Human Phenotype Ontology terms were recognized. You can revise your description with specific symptoms, body locations, or clinical phrases.
          </p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setCurrentStep(2)}
          >
            <ArrowLeft size={16} /> Revise Symptom Narrative
          </button>
        </div>
      )}

      {/* Extracted Findings Grid */}
      {hasAnyFindings && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
          
          {/* PRESENT CLINICAL FINDINGS */}
          <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 'var(--radius-md)', padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#166534', fontWeight: 700, fontSize: '1rem', marginBottom: '0.75rem' }}>
              <CheckCircle2 size={18} /> CLINICAL FINDINGS ({presentObs.length})
            </div>

            {presentObs.length === 0 ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>No active present symptoms identified.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {presentObs.map((obs, idx) => (
                  <div key={idx} style={{ backgroundColor: 'white', border: '1px solid #dcfce7', borderRadius: 'var(--radius-sm)', padding: '0.65rem 0.85rem' }}>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--color-primary)' }}>
                      "{obs.original_text}"
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.35rem', fontSize: '0.825rem', flexWrap: 'wrap' }}>
                      <span style={{ color: '#15803d', fontWeight: 600 }}>→ {obs.hpo_term || 'Phenotype'}</span>
                      {obs.hpo_id && (
                        <span className="badge badge-present" style={{ fontSize: '0.75rem' }}>
                          <Tag size={10} /> {obs.hpo_id}
                        </span>
                      )}
                      {obs.body_site && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', backgroundColor: '#f1f5f9', padding: '0.1rem 0.4rem', borderRadius: '4px' }}>
                          Site: {obs.body_site}
                        </span>
                      )}
                      {obs.severity && obs.severity !== 'UNKNOWN' && (
                        <span style={{ fontSize: '0.75rem', color: '#b45309', backgroundColor: '#fef3c7', padding: '0.1rem 0.4rem', borderRadius: '4px' }}>
                          {obs.severity}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* NEGATED / ABSENT FINDINGS */}
          <div style={{ backgroundColor: '#fff1f2', border: '1px solid #fecdd3', borderRadius: 'var(--radius-md)', padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#9f1239', fontWeight: 700, fontSize: '1rem', marginBottom: '0.75rem' }}>
              <XCircle size={18} /> NEGATED / ABSENT ({absentObs.length})
            </div>

            {absentObs.length === 0 ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>No explicit negations mentioned in narrative.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {absentObs.map((obs, idx) => (
                  <div key={idx} style={{ backgroundColor: 'white', border: '1px solid #ffe4e6', borderRadius: 'var(--radius-sm)', padding: '0.65rem 0.85rem' }}>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#be123c' }}>
                      ✕ "{obs.original_text}"
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.35rem', fontSize: '0.825rem' }}>
                      <span style={{ color: '#9f1239', fontWeight: 600 }}>→ {obs.hpo_term || 'Phenotype'}</span>
                      {obs.hpo_id && (
                        <span className="badge badge-absent" style={{ fontSize: '0.75rem' }}>
                          <Tag size={10} /> {obs.hpo_id}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

      {/* Phenotype Timeline Visualization (Part 7) */}
      <div style={{ marginBottom: '2rem', backgroundColor: 'var(--color-bg-app)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, color: 'var(--color-primary)', fontSize: '0.95rem', marginBottom: '0.75rem' }}>
          <Clock size={18} /> Phenotype Timeline & Course
        </div>

        {timelineEvents.length === 0 ? (
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', fontStyle: 'italic', margin: 0 }}>
            Timeline details were not explicitly stated in the narrative.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', borderLeft: '2px solid var(--color-secondary)', paddingLeft: '1rem', marginLeft: '0.5rem' }}>
            {timelineEvents.map((ev, idx) => (
              <div key={idx} style={{ position: 'relative' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-secondary)' }}>
                  {ev.time}
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>
                  {ev.phrase}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Information Gaps / "What is Missing?" (Part 8) */}
      <div style={{ marginBottom: '2.25rem', backgroundColor: '#fefce8', border: '1px solid #fef08a', borderRadius: 'var(--radius-md)', padding: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#854d0e', fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.5rem' }}>
          <HelpCircle size={18} /> Information that could improve screening
        </div>

        {missingGaps.length === 0 ? (
          <p style={{ fontSize: '0.875rem', color: '#713f12', margin: 0 }}>
            Comprehensive clinical context was provided (demographics, onset, progression, and family history).
          </p>
        ) : (
          <ul style={{ margin: 0, paddingLeft: '1.25rem', color: '#713f12', fontSize: '0.875rem', lineHeight: '1.6' }}>
            {missingGaps.map((gap, idx) => (
              <li key={idx}>{gap}</li>
            ))}
          </ul>
        )}
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1.25rem', borderTop: '1px solid var(--color-border)' }}>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setCurrentStep(2)}
          disabled={isAnalyzing}
        >
          <ArrowLeft size={18} />
          Edit description
        </button>

        <button
          type="button"
          id="continue-screening-btn"
          className={`btn btn-primary ${isAnalyzing ? 'btn-disabled' : ''}`}
          disabled={isAnalyzing}
          onClick={() => runScreening(clinicalText, patientInfo)}
        >
          {isAnalyzing ? 'Running Screening...' : 'Looks correct — Continue to Screening'}
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}
