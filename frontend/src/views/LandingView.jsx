import React from 'react';
import { useScreening } from '../context/ScreeningContext';
import { Stethoscope, ArrowRight, BookOpen, ShieldCheck, Brain, Cpu, CheckCircle, Database } from 'lucide-react';

export default function LandingView() {
  const { setCurrentView, resetScreening } = useScreening();

  const handleStart = () => {
    resetScreening();
    setCurrentView('screening');
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '1000px', margin: '0 auto' }}>
      {/* Hero Section */}
      <div 
        style={{ 
          backgroundColor: 'var(--color-bg-surface)', 
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-xl)',
          padding: '3.5rem 2rem',
          textAlign: 'center',
          boxShadow: 'var(--shadow-lg)',
          marginBottom: '2.5rem',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', padding: '0.35rem 0.85rem', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 700, marginBottom: '1.25rem' }}>
          <ShieldCheck size={16} /> ACADEMIC CLINICAL DECISION-SUPPORT RESEARCH PROTOTYPE
        </div>

        <h1 style={{ fontSize: '2.75rem', color: 'var(--color-primary)', letterSpacing: '-0.02em', marginBottom: '1rem', fontWeight: 800 }}>
          From Patient Language to Phenotype Evidence
        </h1>

        <p style={{ maxWidth: '720px', margin: '0 auto 2rem', fontSize: '1.15rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
          Clinexa converts free-text clinical descriptions into structured phenotype evidence and evaluates whether the resulting pattern warrants rare-disease screening.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
          <button className="btn btn-primary" style={{ padding: '0.85rem 2rem', fontSize: '1.05rem' }} onClick={handleStart}>
            <Stethoscope size={20} />
            Start Guided Screening
          </button>

          <button className="btn btn-secondary" style={{ padding: '0.85rem 2rem', fontSize: '1.05rem' }} onClick={() => setCurrentView('how-it-works')}>
            <BookOpen size={20} />
            How Clinexa Works
          </button>
        </div>

        {/* Quick Entry Points (Part 3.A) */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap', fontSize: '0.875rem', borderTop: '1px solid var(--color-border)', paddingTop: '1.25rem' }}>
          <button
            type="button"
            className="btn btn-text btn-sm"
            onClick={() => setCurrentView('dashboard')}
            style={{ color: 'var(--color-primary)', fontWeight: 600 }}
          >
            → Personal Dashboard
          </button>
          <button
            type="button"
            className="btn btn-text btn-sm"
            onClick={() => setCurrentView('history')}
            style={{ color: 'var(--color-primary)', fontWeight: 600 }}
          >
            → Screening History
          </button>
          <button
            type="button"
            className="btn btn-text btn-sm"
            onClick={() => setCurrentView('how-it-works')}
            style={{ color: 'var(--color-primary)', fontWeight: 600 }}
          >
            → How Results Work
          </button>
          <button
            type="button"
            className="btn btn-text btn-sm"
            onClick={() => setCurrentView('privacy')}
            style={{ color: 'var(--color-primary)', fontWeight: 600 }}
          >
            → Privacy & Safety
          </button>
        </div>
      </div>

      {/* Visual Pipeline Flow */}
      <div className="card" style={{ marginBottom: '2.5rem', padding: '2rem' }}>
        <h2 style={{ textAlign: 'center', fontSize: '1.4rem', color: 'var(--color-primary)', marginBottom: '0.25rem' }}>
          Biomedical Intelligence Pipeline
        </h2>
        <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '2rem' }}>
          From natural language input to explainable phenotype evidence evaluation
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem', textAlign: 'center' }}>
          
          <div style={{ backgroundColor: 'var(--color-bg-app)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '50%', backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.5rem' }}>
              <Stethoscope size={18} />
            </div>
            <h4 style={{ fontSize: '0.9rem', marginBottom: '0.2rem' }}>1. Patient Language</h4>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>Free-text clinical description</p>
          </div>

          <div style={{ backgroundColor: 'var(--color-bg-app)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '50%', backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.5rem' }}>
              <Brain size={18} />
            </div>
            <h4 style={{ fontSize: '0.9rem', marginBottom: '0.2rem' }}>2. Clinical NLP</h4>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>Negation & context detection</p>
          </div>

          <div style={{ backgroundColor: 'var(--color-bg-app)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '50%', backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.5rem' }}>
              <Cpu size={18} />
            </div>
            <h4 style={{ fontSize: '0.9rem', marginBottom: '0.2rem' }}>3. HPO Normalization</h4>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>Standardized HPO concept mapping</p>
          </div>

          <div style={{ backgroundColor: 'var(--color-bg-app)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '50%', backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.5rem' }}>
              <Database size={18} />
            </div>
            <h4 style={{ fontSize: '0.9rem', marginBottom: '0.2rem' }}>4. Biomedical Knowledge</h4>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>Orphanet disease associations</p>
          </div>

          <div style={{ backgroundColor: 'var(--color-bg-app)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '50%', backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.5rem' }}>
              <CheckCircle size={18} />
            </div>
            <h4 style={{ fontSize: '0.9rem', marginBottom: '0.2rem' }}>5. Evidence Screening</h4>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>3-Tier screening status</p>
          </div>

        </div>
      </div>

      {/* Three Feature Cards Only (Part 15 Requirement) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ color: 'var(--color-primary)', marginBottom: '0.75rem' }}>
            <Brain size={28} />
          </div>
          <h3 style={{ fontSize: '1.15rem', marginBottom: '0.4rem', color: 'var(--color-primary)' }}>
            1. Clinical NLP
          </h3>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
            Understands symptoms, explicit negation, family history, and temporal context directly from patient narratives.
          </p>
        </div>

        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ color: 'var(--color-secondary)', marginBottom: '0.75rem' }}>
            <Cpu size={28} />
          </div>
          <h3 style={{ fontSize: '1.15rem', marginBottom: '0.4rem', color: 'var(--color-primary)' }}>
            2. Phenotype Intelligence
          </h3>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
            Maps clinical language to standardized Human Phenotype Ontology (HPO) concepts using exact, synonym, and dense semantic embeddings.
          </p>
        </div>

        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ color: 'var(--color-accent)', marginBottom: '0.75rem' }}>
            <CheckCircle size={28} />
          </div>
          <h3 style={{ fontSize: '1.15rem', marginBottom: '0.4rem', color: 'var(--color-primary)' }}>
            3. Evidence-Based Screening
          </h3>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
            Ranks compatible rare-disease patterns using Information Content weighting without claiming definitive diagnosis or forcing rare disease labels.
          </p>
        </div>
      </div>

      {/* Non-Diagnostic Statement */}
      <div style={{ backgroundColor: 'var(--color-primary-light)', border: '1px solid #bae6fd', borderRadius: 'var(--radius-lg)', padding: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
        <ShieldCheck size={28} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
        <p style={{ color: '#0369a1', fontSize: '0.875rem', lineHeight: '1.5', margin: 0 }}>
          <strong>Medical Safety Notice:</strong> Clinexa provides AI-assisted rare-disease screening support for research and clinical decision support. It does not establish a medical diagnosis or prescribe treatment.
        </p>
      </div>
    </div>
  );
}
