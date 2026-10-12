import React, { useState } from 'react';
import { X, TrendingUp, Check, Trash2 } from 'lucide-react';

export default function ProgressionModal({ isOpen, onClose, onSave, onClear, initialData }) {
  const [formData, setFormData] = useState(() => ({
    trajectory: initialData?.trajectory || '',
    worsening_pace: initialData?.worsening_pace || '',
    episodic: initialData?.episodic || '',
    symptom_free_periods: initialData?.symptom_free_periods || '',
    triggers: initialData?.triggers || '',
    relieving_factors: initialData?.relieving_factors || '',
    associated_symptoms: initialData?.associated_symptoms || '',
    daily_interference: initialData?.daily_interference || '',
    notes: initialData?.notes || '',
  }));

  if (!isOpen) return null;

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  const handleClear = () => {
    if (onClear) onClear();
    onClose();
  };

  return (
    <div className="modal-backdrop animate-fade-in" style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.65)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '1rem',
    }}>
      <div className="card" style={{
        maxWidth: '680px',
        width: '100%',
        maxHeight: '90vh',
        overflowY: 'auto',
        padding: '2rem',
        borderRadius: 'var(--radius-lg)',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.1)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{ backgroundColor: '#ecfdf5', padding: '0.5rem', borderRadius: 'var(--radius-sm)', color: '#059669' }}>
              <TrendingUp size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-primary)', margin: 0 }}>
                Progression & Trajectory Questionnaire
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                How symptoms evolve, triggers, relieving factors, and functional impact
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            aria-label="Close modal"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSave}>
          {/* Question 1: Overall trajectory */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.4rem', display: 'block' }}>
              Overall symptom trajectory over time:
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
              {[
                { id: 'Improving', label: 'Improving' },
                { id: 'Unchanged / Stable', label: 'Unchanged' },
                { id: 'Fluctuating', label: 'Fluctuating' },
                { id: 'Worsening / Progressive', label: 'Worsening' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  className={`btn ${formData.trajectory === opt.id ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.85rem', padding: '0.5rem 0.4rem', textAlign: 'center' }}
                  onClick={() => handleChange('trajectory', opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Question 2: Pace of worsening (if worsening) */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.4rem', display: 'block' }}>
              Did it worsen suddenly or gradually?
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
              {[
                { id: 'Gradually over months/years', label: 'Gradual' },
                { id: 'Suddenly / rapidly', label: 'Sudden' },
                { id: 'Stepwise deterioration', label: 'Stepwise' },
                { id: 'Not applicable / Not worsening', label: 'N/A' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  className={`btn btn-sm ${formData.worsening_pace === opt.id ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.8rem' }}
                  onClick={() => handleChange('worsening_pace', opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Question 3 & 4: Episodes and symptom-free periods */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <div className="form-group">
              <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem', display: 'block' }}>
                Does it occur in distinct episodes?
              </label>
              <select
                className="form-select"
                value={formData.episodic}
                onChange={(e) => handleChange('episodic', e.target.value)}
              >
                <option value="">Select option...</option>
                <option value="Yes, clear episodes / flare-ups">Yes, distinct episodes / flares</option>
                <option value="No, constant background symptom">No, continuous background presence</option>
                <option value="Occasional unpredictable flares">Occasional unpredictable flares</option>
                <option value="Not sure">Not sure</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem', display: 'block' }}>
                Are there symptom-free periods?
              </label>
              <select
                className="form-select"
                value={formData.symptom_free_periods}
                onChange={(e) => handleChange('symptom_free_periods', e.target.value)}
              >
                <option value="">Select option...</option>
                <option value="Yes, completely asymptomatic between episodes">Yes, completely normal between episodes</option>
                <option value="Partial relief only (residual symptoms)">Partial relief only</option>
                <option value="No, never completely free of symptoms">No, never symptom-free</option>
                <option value="Unknown">Unknown</option>
              </select>
            </div>
          </div>

          {/* Question 5 & 6: Triggers & Relieving Factors */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <div className="form-group">
              <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem', display: 'block' }}>
                What makes it worse (triggers)?
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., Physical exertion, cold weather, stress, lack of sleep"
                value={formData.triggers}
                onChange={(e) => handleChange('triggers', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem', display: 'block' }}>
                What makes it better (relieving)?
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., Rest, heat pack, lying in a dark quiet room, hydration"
                value={formData.relieving_factors}
                onChange={(e) => handleChange('relieving_factors', e.target.value)}
              />
            </div>
          </div>

          {/* Question 7: Associated Symptoms */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem', display: 'block' }}>
              Associated symptoms occurring alongside this:
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g., Nausea, dizziness, numbness, skin rash, extreme fatigue"
              value={formData.associated_symptoms}
              onChange={(e) => handleChange('associated_symptoms', e.target.value)}
            />
          </div>

          {/* Question 8: Daily activities interference */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.4rem', display: 'block' }}>
              Does it interfere with daily activities?
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
              {[
                { id: 'None / Minimal', label: 'None / Minimal' },
                { id: 'Mild (manages without changes)', label: 'Mild' },
                { id: 'Moderate (modifies activities)', label: 'Moderate' },
                { id: 'Severe (unable to work/care for self)', label: 'Severe' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  className={`btn btn-sm ${formData.daily_interference === opt.id ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.8rem' }}
                  onClick={() => handleChange('daily_interference', opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Optional notes */}
          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem', display: 'block' }}>
              Additional progression details (optional):
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="Any other changes observed over time"
              value={formData.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1rem', borderTop: '1px solid var(--color-border)' }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ color: '#dc2626', borderColor: '#fca5a5' }}
              onClick={handleClear}
            >
              <Trash2 size={16} /> Clear Answers
            </button>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
              >
                <Check size={16} /> Save Progression Details
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
