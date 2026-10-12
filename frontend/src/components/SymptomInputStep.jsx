import React, { useState } from 'react';
import { useScreening } from '../context/ScreeningContext';
import { 
  ArrowLeft, 
  ArrowRight, 
  Sparkles, 
  AlertCircle, 
  RotateCcw, 
  Clock, 
  TrendingUp, 
  MapPin, 
  Users, 
  CheckCircle2, 
  Plus, 
  Edit3, 
  Trash2 
} from 'lucide-react';

import DurationModal from './questionnaires/DurationModal';
import ProgressionModal from './questionnaires/ProgressionModal';
import BodyAreaModal from './questionnaires/BodyAreaModal';
import FamilyHistoryModal from './questionnaires/FamilyHistoryModal';

export default function SymptomInputStep() {
  const { 
    clinicalText, 
    setClinicalText, 
    questionnaires,
    updateQuestionnaire,
    clearQuestionnaire,
    setCurrentStep, 
    runNLP, 
    isAnalyzing, 
    error, 
    setError 
  } = useScreening();

  const [localError, setLocalError] = useState(null);
  const [showDemoCases, setShowDemoCases] = useState(false);

  // Active modal state
  const [activeModal, setActiveModal] = useState(null); // 'duration', 'progression', 'body_area', 'family_history'

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isAnalyzing) return;

    const trimmed = (clinicalText || '').trim();
    if (trimmed.length < 5) {
      setLocalError('Please describe your symptoms in natural language (minimum 5 characters).');
      return;
    }
    setLocalError(null);
    if (setError) setError(null);
    runNLP(trimmed);
  };

  const handleRetry = () => {
    if (isAnalyzing) return;
    setLocalError(null);
    if (setError) setError(null);
    const trimmed = (clinicalText || '').trim();
    if (trimmed.length >= 5) {
      runNLP(trimmed);
    }
  };

  const activeError = localError || error;

  // Summaries calculation
  const hasDuration = questionnaires?.duration && Object.values(questionnaires.duration).some(v => Boolean(v));
  const hasProgression = questionnaires?.progression && Object.values(questionnaires.progression).some(v => Boolean(v));
  const hasBodyArea = questionnaires?.body_area && (
    (questionnaires.body_area.areas && questionnaires.body_area.areas.length > 0) ||
    Boolean(questionnaires.body_area.laterality) ||
    Boolean(questionnaires.body_area.distribution)
  );
  const hasFamilyHistory = questionnaires?.family_history && Object.values(questionnaires.family_history).some(v => Boolean(v));

  return (
    <div className="card animate-fade-in" style={{ maxWidth: '960px', margin: '0 auto', padding: '2.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '1.25rem' }}>
        <div>
          <h2 style={{ fontSize: '1.6rem', color: 'var(--color-primary)', fontWeight: 800, marginBottom: '0.25rem' }}>
            Describe what has been happening.
          </h2>
          <p style={{ fontSize: '0.925rem', color: 'var(--text-muted)' }}>
            Provide your narrative in your own words, and optionally complete structured questionnaires for timing, progression, location, and family history.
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
            <Sparkles size={14} /> Clinical Narrative Presets:
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '0.8rem', backgroundColor: 'white' }}
              onClick={() => {
                setClinicalText("My skin becomes pale when exposed to sunlight. I experience joint pain in my fingers, nausea almost every morning, and severe migraines. Symptoms began two years ago and have gradually worsened. They primarily affect my upper limbs.");
                setShowDemoCases(false);
                setLocalError(null);
                if (setError) setError(null);
              }}
            >
              Synthetic Case: Multi-Phenotype Alignment
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '0.8rem', backgroundColor: 'white' }}
              onClick={() => {
                setClinicalText("I am 65 years old and have knee pain when walking and occasional lower back pain.");
                setShowDemoCases(false);
                setLocalError(null);
                if (setError) setError(null);
              }}
            >
              Case A: Common Knee/Back Pain
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '0.8rem', backgroundColor: 'white' }}
              onClick={() => {
                setClinicalText("Child with progressive spasticity in legs, seizures, macrocephaly, and severe intellectual disability.");
                setShowDemoCases(false);
                setLocalError(null);
                if (setError) setError(null);
              }}
            >
              Case B: Rare Neuromuscular Pattern
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '0.8rem', backgroundColor: 'white' }}
              onClick={() => {
                setClinicalText("I have progressive weakness in my legs but I do not have difficulty swallowing.");
                setShowDemoCases(false);
                setLocalError(null);
                if (setError) setError(null);
              }}
            >
              Case C: Leg Weakness + Negated Swallowing
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Main Narrative Input */}
        <div className="form-group" style={{ marginBottom: '1.75rem' }}>
          <label className="form-label" style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--color-primary)', marginBottom: '0.5rem', display: 'block' }}>
            Free-Text Clinical Narrative
          </label>
          <textarea
            id="clinical-narrative-textarea"
            className="form-textarea"
            style={{ minHeight: '180px', fontSize: '1.025rem', lineHeight: '1.6', padding: '1rem' }}
            placeholder="Type or paste your narrative here... (e.g., 'I have been experiencing progressive weakness in my legs for about 2 years. I have difficulty climbing stairs, but I do not have difficulty swallowing.')"
            value={clinicalText}
            onChange={(e) => {
              setClinicalText(e.target.value);
              if (localError) setLocalError(null);
              if (setError) setError(null);
            }}
          ></textarea>
        </div>

        {/* Structured Clinical Questionnaires Section (Part 1 Requirement) */}
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--color-primary)', margin: 0 }}>
                Structured Clinical Detail Questionnaires
              </h3>
              <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', margin: '0.15rem 0 0 0' }}>
                Complete any section below to enrich phenotype extraction and differential scoring with structured clinical context.
              </p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '1rem' }}>
            {/* Card 1: Duration & Onset */}
            <div className="card" style={{
              padding: '1.25rem',
              border: hasDuration ? '1px solid #93c5fd' : '1px solid var(--color-border)',
              backgroundColor: hasDuration ? '#f0f9ff' : '#ffffff',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between'
            }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ backgroundColor: '#e0f2fe', color: '#0284c7', padding: '0.4rem', borderRadius: 'var(--radius-sm)' }}>
                      <Clock size={18} />
                    </div>
                    <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--color-primary)' }}>
                      Duration & Onset
                    </span>
                  </div>
                  {hasDuration ? (
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#047857', backgroundColor: '#d1fae5', padding: '0.2rem 0.5rem', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <CheckCircle2 size={12} /> Completed
                    </span>
                  ) : (
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', backgroundColor: '#f1f5f9', padding: '0.2rem 0.5rem', borderRadius: '12px' }}>
                      Optional
                    </span>
                  )}
                </div>

                {hasDuration ? (
                  <div style={{ fontSize: '0.825rem', color: '#334155', lineHeight: '1.5', marginBottom: '0.75rem', backgroundColor: 'rgba(255,255,255,0.7)', padding: '0.6rem 0.75rem', borderRadius: 'var(--radius-sm)' }}>
                    {questionnaires.duration.onset_timing && <div>• <strong>Onset:</strong> {questionnaires.duration.onset_timing}</div>}
                    {questionnaires.duration.duration_value && <div>• <strong>Duration:</strong> {questionnaires.duration.duration_value} {questionnaires.duration.duration_unit}</div>}
                    {questionnaires.duration.temporal_pattern && <div>• <strong>Pattern:</strong> {questionnaires.duration.temporal_pattern} ({questionnaires.duration.onset_pattern || 'onset'})</div>}
                    {questionnaires.duration.frequency && <div>• <strong>Frequency:</strong> {questionnaires.duration.frequency}</div>}
                  </div>
                ) : (
                  <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                    Capture exact onset timeframe, constant vs. intermittent nature, frequency, and changes over time.
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', paddingTop: '0.5rem', borderTop: '1px solid rgba(0,0,0,0.05)' }}>
                {hasDuration ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.775rem', padding: '0.25rem 0.5rem', color: '#dc2626' }}
                      onClick={() => clearQuestionnaire('duration')}
                    >
                      <Trash2 size={13} /> Clear
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.775rem', padding: '0.25rem 0.65rem' }}
                      onClick={() => setActiveModal('duration')}
                    >
                      <Edit3 size={13} /> Edit Answers
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                    onClick={() => setActiveModal('duration')}
                  >
                    <Plus size={14} /> Add Duration Details
                  </button>
                )}
              </div>
            </div>

            {/* Card 2: Progression & Trajectory */}
            <div className="card" style={{
              padding: '1.25rem',
              border: hasProgression ? '1px solid #a7f3d0' : '1px solid var(--color-border)',
              backgroundColor: hasProgression ? '#f0fdf4' : '#ffffff',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between'
            }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ backgroundColor: '#ecfdf5', color: '#059669', padding: '0.4rem', borderRadius: 'var(--radius-sm)' }}>
                      <TrendingUp size={18} />
                    </div>
                    <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--color-primary)' }}>
                      Progression & Trajectory
                    </span>
                  </div>
                  {hasProgression ? (
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#047857', backgroundColor: '#d1fae5', padding: '0.2rem 0.5rem', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <CheckCircle2 size={12} /> Completed
                    </span>
                  ) : (
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', backgroundColor: '#f1f5f9', padding: '0.2rem 0.5rem', borderRadius: '12px' }}>
                      Optional
                    </span>
                  )}
                </div>

                {hasProgression ? (
                  <div style={{ fontSize: '0.825rem', color: '#334155', lineHeight: '1.5', marginBottom: '0.75rem', backgroundColor: 'rgba(255,255,255,0.7)', padding: '0.6rem 0.75rem', borderRadius: 'var(--radius-sm)' }}>
                    {questionnaires.progression.trajectory && <div>• <strong>Trajectory:</strong> {questionnaires.progression.trajectory}</div>}
                    {questionnaires.progression.triggers && <div>• <strong>Triggers:</strong> {questionnaires.progression.triggers}</div>}
                    {questionnaires.progression.relieving_factors && <div>• <strong>Relieving:</strong> {questionnaires.progression.relieving_factors}</div>}
                    {questionnaires.progression.daily_interference && <div>• <strong>Daily Impact:</strong> {questionnaires.progression.daily_interference}</div>}
                  </div>
                ) : (
                  <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                    Record whether symptoms are worsening, fluctuating or episodic, triggers, and functional impact.
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', paddingTop: '0.5rem', borderTop: '1px solid rgba(0,0,0,0.05)' }}>
                {hasProgression ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.775rem', padding: '0.25rem 0.5rem', color: '#dc2626' }}
                      onClick={() => clearQuestionnaire('progression')}
                    >
                      <Trash2 size={13} /> Clear
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.775rem', padding: '0.25rem 0.65rem' }}
                      onClick={() => setActiveModal('progression')}
                    >
                      <Edit3 size={13} /> Edit Answers
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                    onClick={() => setActiveModal('progression')}
                  >
                    <Plus size={14} /> Add Progression Details
                  </button>
                )}
              </div>
            </div>

            {/* Card 3: Affected Body Area */}
            <div className="card" style={{
              padding: '1.25rem',
              border: hasBodyArea ? '1px solid #fde68a' : '1px solid var(--color-border)',
              backgroundColor: hasBodyArea ? '#fffbeb' : '#ffffff',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between'
            }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ backgroundColor: '#fef3c7', color: '#d97706', padding: '0.4rem', borderRadius: 'var(--radius-sm)' }}>
                      <MapPin size={18} />
                    </div>
                    <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--color-primary)' }}>
                      Affected Body Area
                    </span>
                  </div>
                  {hasBodyArea ? (
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#047857', backgroundColor: '#d1fae5', padding: '0.2rem 0.5rem', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <CheckCircle2 size={12} /> Completed
                    </span>
                  ) : (
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', backgroundColor: '#f1f5f9', padding: '0.2rem 0.5rem', borderRadius: '12px' }}>
                      Optional
                    </span>
                  )}
                </div>

                {hasBodyArea ? (
                  <div style={{ fontSize: '0.825rem', color: '#334155', lineHeight: '1.5', marginBottom: '0.75rem', backgroundColor: 'rgba(255,255,255,0.7)', padding: '0.6rem 0.75rem', borderRadius: 'var(--radius-sm)' }}>
                    {questionnaires.body_area.areas && questionnaires.body_area.areas.length > 0 && (
                      <div>• <strong>Areas:</strong> {questionnaires.body_area.areas.join(', ')}</div>
                    )}
                    {questionnaires.body_area.laterality && <div>• <strong>Laterality:</strong> {questionnaires.body_area.laterality}</div>}
                    {questionnaires.body_area.distribution && <div>• <strong>Distribution:</strong> {questionnaires.body_area.distribution}</div>}
                    {questionnaires.body_area.radiation === 'Yes' && <div>• <strong>Radiates to:</strong> {questionnaires.body_area.radiation_target || 'Yes'}</div>}
                  </div>
                ) : (
                  <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                    Identify precise or regional body zones, laterality (left/right/bilateral), and radiating paths.
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', paddingTop: '0.5rem', borderTop: '1px solid rgba(0,0,0,0.05)' }}>
                {hasBodyArea ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.775rem', padding: '0.25rem 0.5rem', color: '#dc2626' }}
                      onClick={() => clearQuestionnaire('body_area')}
                    >
                      <Trash2 size={13} /> Clear
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.775rem', padding: '0.25rem 0.65rem' }}
                      onClick={() => setActiveModal('body_area')}
                    >
                      <Edit3 size={13} /> Edit Answers
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                    onClick={() => setActiveModal('body_area')}
                  >
                    <Plus size={14} /> Add Body Area Details
                  </button>
                )}
              </div>
            </div>

            {/* Card 4: Family History */}
            <div className="card" style={{
              padding: '1.25rem',
              border: hasFamilyHistory ? '1px solid #e9d5ff' : '1px solid var(--color-border)',
              backgroundColor: hasFamilyHistory ? '#faf5ff' : '#ffffff',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between'
            }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ backgroundColor: '#f3e8ff', color: '#7e22ce', padding: '0.4rem', borderRadius: 'var(--radius-sm)' }}>
                      <Users size={18} />
                    </div>
                    <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--color-primary)' }}>
                      Family Clinical History
                    </span>
                  </div>
                  {hasFamilyHistory ? (
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#047857', backgroundColor: '#d1fae5', padding: '0.2rem 0.5rem', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <CheckCircle2 size={12} /> Completed
                    </span>
                  ) : (
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', backgroundColor: '#f1f5f9', padding: '0.2rem 0.5rem', borderRadius: '12px' }}>
                      Optional
                    </span>
                  )}
                </div>

                {hasFamilyHistory ? (
                  <div style={{ fontSize: '0.825rem', color: '#334155', lineHeight: '1.5', marginBottom: '0.75rem', backgroundColor: 'rgba(255,255,255,0.7)', padding: '0.6rem 0.75rem', borderRadius: 'var(--radius-sm)' }}>
                    <div>• <strong>Status:</strong> {questionnaires.family_history.has_relative}</div>
                    {questionnaires.family_history.relative_relation && (
                      <div>• <strong>Relative:</strong> {questionnaires.family_history.relative_relation}</div>
                    )}
                    {questionnaires.family_history.known_diagnosis && (
                      <div>• <strong>Diagnosis:</strong> {questionnaires.family_history.known_diagnosis}</div>
                    )}
                  </div>
                ) : (
                  <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                    Note biological relatives with similar symptoms or confirmed medical diagnoses.
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', paddingTop: '0.5rem', borderTop: '1px solid rgba(0,0,0,0.05)' }}>
                {hasFamilyHistory ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.775rem', padding: '0.25rem 0.5rem', color: '#dc2626' }}
                      onClick={() => clearQuestionnaire('family_history')}
                    >
                      <Trash2 size={13} /> Clear
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.775rem', padding: '0.25rem 0.65rem' }}
                      onClick={() => setActiveModal('family_history')}
                    >
                      <Edit3 size={13} /> Edit Answers
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                    onClick={() => setActiveModal('family_history')}
                  >
                    <Plus size={14} /> Add Family Details
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {activeError && (
          <div style={{ backgroundColor: '#ffe4e6', color: '#be123c', border: '1px solid #fecdd3', padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', fontSize: '0.9rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{activeError}</span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem', gap: '0.3rem', backgroundColor: 'white' }}
              onClick={handleRetry}
              disabled={isAnalyzing}
            >
              <RotateCcw size={12} /> Retry
            </button>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1.25rem', borderTop: '1px solid var(--color-border)' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setCurrentStep(1)}
            disabled={isAnalyzing}
          >
            <ArrowLeft size={18} />
            Back to Patient Context
          </button>

          <button
            type="submit"
            id="extract-findings-btn"
            className={`btn btn-primary ${isAnalyzing ? 'btn-disabled' : ''}`}
            disabled={isAnalyzing}
          >
            {isAnalyzing ? 'Extracting Findings...' : 'Extract Clinical Findings'}
            <ArrowRight size={18} />
          </button>
        </div>
      </form>

      {/* Render Modals */}
      <DurationModal
        isOpen={activeModal === 'duration'}
        onClose={() => setActiveModal(null)}
        initialData={questionnaires?.duration}
        onSave={(data) => updateQuestionnaire('duration', data)}
        onClear={() => clearQuestionnaire('duration')}
      />

      <ProgressionModal
        isOpen={activeModal === 'progression'}
        onClose={() => setActiveModal(null)}
        initialData={questionnaires?.progression}
        onSave={(data) => updateQuestionnaire('progression', data)}
        onClear={() => clearQuestionnaire('progression')}
      />

      <BodyAreaModal
        isOpen={activeModal === 'body_area'}
        onClose={() => setActiveModal(null)}
        initialData={questionnaires?.body_area}
        onSave={(data) => updateQuestionnaire('body_area', data)}
        onClear={() => clearQuestionnaire('body_area')}
      />

      <FamilyHistoryModal
        isOpen={activeModal === 'family_history'}
        onClose={() => setActiveModal(null)}
        initialData={questionnaires?.family_history}
        onSave={(data) => updateQuestionnaire('family_history', data)}
        onClear={() => clearQuestionnaire('family_history')}
      />
    </div>
  );
}
