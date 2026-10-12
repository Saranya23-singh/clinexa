import React from 'react';
import { useScreening } from '../context/ScreeningContext';
import { Shield, BookOpen, Cpu, HeartPulse } from 'lucide-react';

export default function Footer() {
  const { setCurrentView } = useScreening();

  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.75rem', color: 'var(--color-primary)' }}>
            <HeartPulse size={20} />
            CLINEXA Framework
          </h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
            An intelligent AI framework for rare disease screening and clinical reasoning using Human Phenotype Ontology (HPO), Orphanet knowledge graphs, and clinical NLP.
          </p>
        </div>

        <div>
          <h5 style={{ color: 'var(--color-primary)', marginBottom: '0.75rem' }}>Navigation</h5>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.875rem' }}>
            <li><a href="#home" onClick={(e) => { e.preventDefault(); setCurrentView('landing'); }} style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Home Landing Page</a></li>
            <li><a href="#screen" onClick={(e) => { e.preventDefault(); setCurrentView('screening'); }} style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Patient Screening Wizard</a></li>
            <li><a href="#clinician" onClick={(e) => { e.preventDefault(); setCurrentView('clinician'); }} style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Clinician Review Dashboard</a></li>
            <li><a href="#how" onClick={(e) => { e.preventDefault(); setCurrentView('how-it-works'); }} style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>How Clinexa Works</a></li>
          </ul>
        </div>

        <div>
          <h5 style={{ color: 'var(--color-primary)', marginBottom: '0.75rem' }}>Academic Standards</h5>
          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
            Built using standard Human Phenotype Ontology (HPO release 2024), Orphanet rare disease annotations, and deterministic evidence-weighted screening logic.
          </p>
        </div>
      </div>

      <div className="footer-bottom">
        <p>
          © 2026 CLINEXA Research Prototype | Final-Year B.Tech Computer Science / Data Science Project
        </p>
        <p style={{ marginTop: '0.25rem', fontSize: '0.75rem', color: 'var(--text-light)' }}>
          Disclaimer: Clinexa is a clinical decision-support research prototype. It does not provide medical diagnoses or replace licensed physician consultation.
        </p>
      </div>
    </footer>
  );
}
