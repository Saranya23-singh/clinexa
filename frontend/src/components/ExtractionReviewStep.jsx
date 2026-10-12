import React from 'react';
import { useScreening } from '../context/ScreeningContext';
import { CheckCircle2, XCircle, HelpCircle, ArrowLeft, ArrowRight, Clock, Info, ShieldAlert, Sparkles, Tag } from 'lucide-react';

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
      <div className="card text-center padding-xl">
        <p>No extraction results available.</p>
        <button className="btn btn-secondary mt-md" onClick={() => setCurrentStep(2)}>
          Back to Symptom Description
        </button>
      </div>
    );
  }

  const { observations, patient_context } = nlpResult;

  const presentObs = observations.filter(o => o.status === 'PRESENT' || o.status === 'NORMALIZED');
  const absentObs = observations.filter(o => o.status === 'ABSENT');
  const historicalObs = observations.filter(o => o.status === 'HISTORICAL');
  const familyObs = observations.filter(o => o.status === 'FAMILY_HISTORY');

  // Identify Missing Information Gaps (Part 8)
  const missingGaps = [];
  if (!patient_context.family_history && !patientInfo.family_history && familyObs.length === 0) {
    missingGaps.push("Family history was not provided.");
  }
  if (!patient_context.onset_age && !patientInfo.onset_age) {
    missingGaps.push("Age of onset was not provided.");
  }
  if (!patient_context.progression && !patientInfo.progression && !observations.some(o => o.progression !== 'UNKNOWN')) {
    missingGaps.push("Progression pattern (stable vs. worsening) was not specified.");
  }
  if (!patient_context.duration_months && !patientInfo.duration_months && !observations.some(o => o.duration_months)) {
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

      {/* Extracted Findings Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        
        {/* PRESENT CLINICAL FINDINGS */}
        <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 'var(--radius-md)', padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#166534', fontWeight: 700, fontSize: '1rem', marginBottom: '0.75rem' }}>
            <CheckCircle2 size={18} /> CLINICAL FINDINGS ({presentObs.length})
          </div>

          {presentObs.length === 0 ? (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No present symptoms detected.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {presentObs.map((obs, idx) => (
                <div key={idx} style={{ backgroundColor: 'white', border: '1px solid #dcfce7', borderRadius: 'var(--radius-sm)', padding: '0.65rem 0.85rem' }}>
                  <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--color-primary)' }}>
                    "{obs.original_text}"
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.35rem', fontSize: '0.825rem' }}>
                    <span style={{ color: '#15803d', fontWeight: 600 }}>→ {obs.hpo_term || 'Phenotype'}</span>
                    {obs.hpo_id && (
                      <span className="badge badge-present" style={{ fontSize: '0.75rem' }}>
                        <Tag size={10} /> {obs.hpo_id}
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
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No explicit negations mentioned.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {absentObs.map((obs, idx) => (
                <div key={idx} style={{ backgroundColor: 'white', border: '1px solid #ffe4e6', borderRadius: 'var(--radius-sm)', padding: '0.65rem 0.85rem' }}>
                  <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#be123c' }}>
                    "✕ {obs.original_text}"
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

      {/* Phenotype Timeline Visualization (Part 7) */}
      <div style={{ marginBottom: '2rem', backgroundColor: 'var(--color-bg-app)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, color: 'var(--color-primary)', fontSize: '0.95rem', marginBottom: '0.75rem' }}>
          <Clock size={18} /> Phenotype Timeline & Course
        </div>

        {timelineEvents.length === 0 ? (
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', fontStyle: 'italic', margin: 0 }}>
            Timeline unavailable from the information provided.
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
        >
          <ArrowLeft size={18} />
          Edit description
        </button>

        <button
          type="button"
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
