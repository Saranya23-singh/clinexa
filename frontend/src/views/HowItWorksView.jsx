import React from 'react';
import { useScreening } from '../context/ScreeningContext';
import { Cpu, Brain, Database, Layers, ShieldCheck, ArrowRight } from 'lucide-react';

export default function HowItWorksView() {
  const { setCurrentView } = useScreening();

  return (
    <div className="animate-fade-in" style={{ maxWidth: '900px', margin: '0 auto' }}>
      
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <h1 style={{ fontSize: '2.25rem', color: 'var(--color-primary)', marginBottom: '0.75rem' }}>
          How Clinexa Works
        </h1>
        <p style={{ fontSize: '1.1rem', color: 'var(--text-muted)', maxWidth: '640px', margin: '0 auto' }}>
          A transparent, evidence-weighted computational framework for rare-disease phenotype matching and clinical reasoning.
        </p>
      </div>

      {/* Stage-by-Stage Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem', marginBottom: '3rem' }}>
        
        <div className="card" style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontWeight: 800, fontSize: '1.25rem' }}>
            1
          </div>
          <div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>Phase 4 Clinical Natural Language Processing (NLP)</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6' }}>
              Patient narratives are processed to extract discrete clinical clauses. The system detects explicit negation (e.g., "no difficulty swallowing"), family history references (e.g., "mother had seizures"), historical symptoms, body locations, and temporal durations.
            </p>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontWeight: 800, fontSize: '1.25rem' }}>
            2
          </div>
          <div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>Phase 2 Phenotype Normalization & HPO Mapping</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6' }}>
              Extracted symptom phrases are standardized against 19,836 Human Phenotype Ontology (HPO) concepts using multi-tier exact string, synonym lookup, and dense sentence embedding similarity (`sentence-transformers/all-MiniLM-L6-v2`).
            </p>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontWeight: 800, fontSize: '1.25rem' }}>
            3
          </div>
          <div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>Phase 3 Orphanet & Monarch Biomedical Knowledge Graph</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6' }}>
              The system connects to 11,456 rare disease records, 208,352 HPO phenotype associations, and Orphanet clinical frequency annotations (`OBLIGATE`, `VERY_FREQUENT`, `FREQUENT`, `OCCASIONAL`, `VERY_RARE`).
            </p>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontWeight: 800, fontSize: '1.25rem' }}>
            4
          </div>
          <div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>Phase 5 Information Content & Deterministic Scoring</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6' }}>
              Candidate diseases are scored using Information Content $IC(p) = -\log_2(P(p))$ weighting. Rare, discriminatory phenotypes (e.g., macrocephaly, dysostosis) receive high weights, while common nonspecific symptoms (e.g., knee pain, fatigue) receive low weights. Explicitly negated characteristic phenotypes subtract negative score penalties.
            </p>
          </div>
        </div>

      </div>

      {/* Non-Diagnostic Statement */}
      <div style={{ backgroundColor: 'var(--color-bg-subtle)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '2rem', textAlign: 'center' }}>
        <h3 style={{ fontSize: '1.3rem', marginBottom: '0.5rem' }}>Why Clinexa Does Not Diagnose</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', maxWidth: '680px', margin: '0 auto 1.5rem', lineHeight: '1.6' }}>
          Rare genetic diseases require comprehensive clinical evaluation, dysmorphology examination, biochemical testing, and genomic sequencing. Clinexa acts purely as a clinical decision-support filter to help clinicians detect rare multi-phenotype signals.
        </p>
        <button className="btn btn-primary" onClick={() => setCurrentView('screening')}>
          Start Guided Patient Screening
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}
