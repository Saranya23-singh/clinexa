import React, { useEffect, useState } from 'react';
import { Activity, CheckCircle2, Loader2, Database, Brain, Sparkles } from 'lucide-react';

export default function AnalysisLoadingStep() {
  const [activeStage, setActiveStage] = useState(0);

  const stages = [
    { title: 'Clinical text narrative received', detail: 'Parsing raw patient narrative into sentence clauses...' },
    { title: 'Extracting symptoms & negation context', detail: 'Executing Phase 4 Clinical NLP layer (present vs negated vs family history)...' },
    { title: 'Normalizing phenotypes to HPO ontology', detail: 'Mapping clinical concepts to HPO IDs (Exact, Synonym & MiniLM dense embeddings)...' },
    { title: 'Calculating Information Content (IC) weights', detail: 'Evaluating phenotype specificity & Orphanet frequency multipliers...' },
    { title: 'Consulting Orphanet & Monarch Knowledge Bases', detail: 'Retrieving candidate rare disease profiles and phenotype associations...' },
    { title: 'Evaluating evidence & abstention criteria', detail: 'Computing positive score, negative evidence penalties, and 3-tier outcome...' }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStage(prev => {
        if (prev < stages.length - 1) return prev + 1;
        return prev;
      });
    }, 600);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="card animate-fade-in" style={{ maxWidth: '680px', margin: '0 auto', textAlign: 'center', padding: '3rem 2rem' }}>
      <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem' }}>
        <Brain size={36} className="pulse-loading" />
      </div>

      <h2 style={{ fontSize: '1.6rem', marginBottom: '0.5rem' }}>Analyzing Patient Phenotype Evidence</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginBottom: '2.5rem' }}>
        Executing Clinexa multi-tier clinical NLP and deterministic rare-disease screening engine...
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', textAlign: 'left', maxWidth: '540px', margin: '0 auto' }}>
        {stages.map((stage, idx) => {
          const isDone = idx < activeStage;
          const isCurrent = idx === activeStage;
          
          return (
            <div 
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '1rem',
                padding: '0.75rem 1rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: isCurrent ? 'var(--color-primary-light)' : (isDone ? '#f0fdf4' : 'var(--color-bg-subtle)'),
                border: isCurrent ? '1px solid var(--color-primary)' : (isDone ? '1px solid #bbf7d0' : '1px solid transparent'),
                transition: 'all 0.3s ease'
              }}
            >
              <div style={{ marginTop: '2px' }}>
                {isDone ? (
                  <CheckCircle2 size={20} style={{ color: '#16a34a' }} />
                ) : isCurrent ? (
                  <Loader2 size={20} className="pulse-loading" style={{ color: 'var(--color-primary)' }} />
                ) : (
                  <div style={{ width: '20px', height: '20px', borderRadius: '50%', border: '2px solid var(--color-border)', display: 'inline-block' }} />
                )}
              </div>

              <div>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: isCurrent ? 'var(--color-primary)' : (isDone ? '#15803d' : 'var(--text-muted)') }}>
                  {stage.title}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-light)', marginTop: '2px' }}>
                  {stage.detail}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
