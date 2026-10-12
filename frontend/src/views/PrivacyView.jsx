import React from 'react';
import { ShieldCheck, Lock, EyeOff, FileText, AlertCircle } from 'lucide-react';

export default function PrivacyView() {
  return (
    <div className="animate-fade-in" style={{ maxWidth: '840px', margin: '0 auto' }}>
      
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <div style={{ width: '54px', height: '54px', borderRadius: '50%', backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
          <ShieldCheck size={32} />
        </div>
        <h1 style={{ fontSize: '2.25rem', color: 'var(--color-primary)', marginBottom: '0.5rem' }}>
          Data Privacy & Clinical Safety
        </h1>
        <p style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>
          Information on data handling, confidentiality, and academic research scope.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        <div className="card">
          <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Lock size={20} style={{ color: 'var(--color-primary)' }} />
            Data Isolation & Confidentiality
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6' }}>
            Clinexa uses patient demographic inputs and symptom narratives solely to compute phenotype similarity and screening results within the active application session. No health information is stored in external cloud databases or shared with third-party tracking services.
          </p>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <EyeOff size={20} style={{ color: 'var(--color-secondary)' }} />
            No Personal Identifiable Information (PII) Required
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6' }}>
            The application does not collect patient names, social security numbers, addresses, or phone numbers. All screening operations run anonymously against local phenotype embeddings and biomedical knowledge graphs.
          </p>
        </div>

        <div className="card" style={{ borderLeft: '4px solid var(--color-primary)' }}>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={20} style={{ color: 'var(--color-primary)' }} />
            Academic Research Scope & Compliance Statement
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '0.75rem' }}>
            Clinexa is a B.Tech Computer Science / Data Science final-year research prototype designed for clinical decision-support investigation.
          </p>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-light)', backgroundColor: 'var(--color-bg-subtle)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)' }}>
            Note: As an academic software prototype, Clinexa does not claim FDA approval, CE mark certification, HIPAA production compliance, or hospital EHR integration certification.
          </div>
        </div>

      </div>
    </div>
  );
}
