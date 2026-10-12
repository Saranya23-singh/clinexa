import React, { useState } from 'react';
import { useScreening } from '../context/ScreeningContext';
import { MessageSquare, ArrowLeft, ArrowRight, Sparkles, AlertCircle, PlusCircle, HelpCircle } from 'lucide-react';

export default function SymptomInputStep() {
  const { clinicalText, setClinicalText, setCurrentStep, runNLP, isAnalyzing, error } = useScreening();
  const [localError, setLocalError] = useState(null);
  const [showDemoCases, setShowDemoCases] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!clinicalText || clinicalText.trim().length < 5) {
      setLocalError('Please describe your symptoms in natural language (minimum 5 characters).');
      return;
    }
    setLocalError(null);
    runNLP(clinicalText);
  };

  const appendText = (snippet) => {
    if (!clinicalText) {
      setClinicalText(snippet);
    } else if (clinicalText.endsWith('.') || clinicalText.endsWith(' ')) {
      setClinicalText(`${clinicalText} ${snippet}`);
    } else {
      setClinicalText(`${clinicalText}. ${snippet}`);
    }
  };

  return (
    <div className="card animate-fade-in" style={{ maxWidth: '880px', margin: '0 auto', padding: '2.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '1.25rem' }}>
        <div>
          <h2 style={{ fontSize: '1.6rem', color: 'var(--color-primary)', fontWeight: 800, marginBottom: '0.25rem' }}>
            Describe what has been happening.
          </h2>
          <p style={{ fontSize: '0.925rem', color: 'var(--text-muted)' }}>
            You can describe your symptoms in your own words. Clinexa will identify clinically relevant findings automatically.
          </p>
        </div>

        {/* Demo Mode Button */}
        <button
          type="button"
          className="btn btn-secondary"
          style={{ fontSize: '0.8rem', padding: '0.4rem 0.75rem', gap: '0.35rem' }}
          onClick={() => setShowDemoCases(!showDemoCases)}
        >
          <Sparkles size={14} />
          {showDemoCases ? 'Hide Sample Cases' : 'Try a sample case'}
        </button>
      </div>

      {/* Developer Demo Sample Drawer */}
      {showDemoCases && (
        <div style={{ marginBottom: '1.5rem', backgroundColor: 'var(--color-primary-light)', padding: '1rem 1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid #bae6fd' }}>
          <div style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--color-primary)', marginBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Sparkles size={14} /> Developer Demo Presets:
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '0.8rem', backgroundColor: 'white' }}
              onClick={() => {
                setClinicalText("I am 65 years old and have knee pain when walking and occasional lower back pain.");
                setShowDemoCases(false);
              }}
            >
              Case A: Common Knee/Back Pain (Outcome A)
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '0.8rem', backgroundColor: 'white' }}
              onClick={() => {
                setClinicalText("Child with progressive spasticity in legs, seizures, macrocephaly, and severe intellectual disability.");
                setShowDemoCases(false);
              }}
            >
              Case B: Rare Neuromuscular Pattern (Outcome C)
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '0.8rem', backgroundColor: 'white' }}
              onClick={() => {
                setClinicalText("I have progressive weakness in my legs but I do not have difficulty swallowing.");
                setShowDemoCases(false);
              }}
            >
              Case C: Leg Weakness + Negated Swallowing (Negation)
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group" style={{ marginBottom: '1rem' }}>
          <textarea
            className="form-textarea"
            style={{ minHeight: '200px', fontSize: '1.05rem', lineHeight: '1.6', padding: '1rem' }}
            placeholder="Type or paste your narrative here... (e.g., 'I have been experiencing progressive weakness in my legs for about 2 years. I have difficulty climbing stairs, but I do not have difficulty swallowing.')"
            value={clinicalText}
            onChange={(e) => {
              setClinicalText(e.target.value);
              if (localError) setLocalError(null);
            }}
          ></textarea>
        </div>

        {/* Optional Quick Input Helper Chips */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: 600 }}>
            Optional detail helpers (click to append to narrative):
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '0.8rem', padding: '0.35rem 0.65rem' }}
              onClick={() => appendText("Symptoms started 2 years ago.")}
            >
              <PlusCircle size={14} /> Add duration
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '0.8rem', padding: '0.35rem 0.65rem' }}
              onClick={() => appendText("Symptoms have been gradually getting worse over time.")}
            >
              <PlusCircle size={14} /> Add progression
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '0.8rem', padding: '0.35rem 0.65rem' }}
              onClick={() => appendText("Primarily affecting lower limbs and legs.")}
            >
              <PlusCircle size={14} /> Add affected body area
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '0.8rem', padding: '0.35rem 0.65rem' }}
              onClick={() => appendText("My father had similar symptoms.")}
            >
              <PlusCircle size={14} /> Add family history
            </button>
          </div>
        </div>

        {(localError || error) && (
          <div style={{ backgroundColor: '#ffe4e6', color: '#be123c', border: '1px solid #fecdd3', padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}>
            <AlertCircle size={18} />
            {localError || error}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1.25rem', borderTop: '1px solid var(--color-border)' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setCurrentStep(1)}
          >
            <ArrowLeft size={18} />
            Back to Patient Context
          </button>

          <button
            type="submit"
            className={`btn btn-primary ${isAnalyzing ? 'btn-disabled' : ''}`}
            disabled={isAnalyzing}
          >
            {isAnalyzing ? 'Extracting Findings...' : 'Extract Clinical Findings'}
            <ArrowRight size={18} />
          </button>
        </div>
      </form>
    </div>
  );
}
