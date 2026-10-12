import React, { useState } from 'react';
import { X, Clock, Check, Trash2 } from 'lucide-react';

export default function DurationModal({ isOpen, onClose, onSave, onClear, initialData }) {
  const [formData, setFormData] = useState(() => ({
    onset_timing: initialData?.onset_timing || '',
    onset_pattern: initialData?.onset_pattern || '',
    duration_value: initialData?.duration_value || '',
    duration_unit: initialData?.duration_unit || 'months',
    temporal_pattern: initialData?.temporal_pattern || '',
    frequency: initialData?.frequency || '',
    episode_duration: initialData?.episode_duration || '',
    duration_change: initialData?.duration_change || '',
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
        maxWidth: '640px',
        width: '100%',
        maxHeight: '90vh',
        overflowY: 'auto',
        padding: '2rem',
        borderRadius: 'var(--radius-lg)',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.1)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{ backgroundColor: 'var(--color-primary-light)', padding: '0.5rem', borderRadius: 'var(--radius-sm)', color: 'var(--color-primary)' }}>
              <Clock size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-primary)', margin: 0 }}>
                Duration & Onset Questionnaire
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                Structured clinical timing context (estimates are completely acceptable)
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
          {/* Question 1: When did symptoms first begin? */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.4rem', display: 'block' }}>
              When did the symptoms first begin?
            </label>
            <select
              className="form-select"
              value={formData.onset_timing}
              onChange={(e) => handleChange('onset_timing', e.target.value)}
              style={{ width: '100%' }}
            >
              <option value="">Select approximate onset timeframe...</option>
              <option value="Within the past 48 hours">Within the past 48 hours (Acute)</option>
              <option value="Within the past 1-4 weeks">Within the past 1-4 weeks (Subacute)</option>
              <option value="1 to 6 months ago">1 to 6 months ago</option>
              <option value="6 to 12 months ago">6 to 12 months ago</option>
              <option value="1 to 3 years ago">1 to 3 years ago</option>
              <option value="More than 3 years ago">More than 3 years ago</option>
              <option value="Present since childhood/infancy">Present since childhood / infancy</option>
              <option value="Not sure / Unknown">Not sure / Unknown</option>
            </select>
          </div>

          {/* Question 2: Did it begin suddenly or gradually? */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.4rem', display: 'block' }}>
              Did it begin suddenly or gradually?
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
              {[
                { id: 'Sudden', label: 'Sudden (abrupt onset)' },
                { id: 'Gradual', label: 'Gradual (insidious)' },
                { id: 'Not sure', label: 'Not sure / Unclear' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  className={`btn ${formData.onset_pattern === opt.id ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.85rem', padding: '0.5rem 0.6rem', textAlign: 'center' }}
                  onClick={() => handleChange('onset_pattern', opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Question 3: How long has it been present? */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.4rem', display: 'block' }}>
              Total duration present (approximate):
            </label>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <input
                type="number"
                min="1"
                placeholder="Number (e.g. 6)"
                className="form-input"
                style={{ flex: 1 }}
                value={formData.duration_value}
                onChange={(e) => handleChange('duration_value', e.target.value)}
              />
              <select
                className="form-select"
                style={{ width: '140px' }}
                value={formData.duration_unit}
                onChange={(e) => handleChange('duration_unit', e.target.value)}
              >
                <option value="days">Days</option>
                <option value="weeks">Weeks</option>
                <option value="months">Months</option>
                <option value="years">Years</option>
              </select>
            </div>
          </div>

          {/* Question 4: Is it constant or intermittent? */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.4rem', display: 'block' }}>
              Is the symptom constant or intermittent?
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem' }}>
              {[
                { id: 'Constant', label: 'Constant (always present)' },
                { id: 'Intermittent', label: 'Intermittent (comes and goes)' },
                { id: 'Episodic', label: 'Episodic / Attack-like' },
                { id: 'Fluctuating', label: 'Fluctuating in intensity' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  className={`btn ${formData.temporal_pattern === opt.id ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.85rem', padding: '0.5rem 0.6rem' }}
                  onClick={() => handleChange('temporal_pattern', opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Question 5: Frequency & Episode Length */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <div className="form-group">
              <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem', display: 'block' }}>
                How frequently does it occur?
              </label>
              <select
                className="form-select"
                value={formData.frequency}
                onChange={(e) => handleChange('frequency', e.target.value)}
              >
                <option value="">Select frequency...</option>
                <option value="Multiple times daily">Multiple times a day</option>
                <option value="Daily">Daily</option>
                <option value="Several times a week">Several times a week</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly / Occasional">Monthly / Sporadic</option>
                <option value="Continuous">Continuous without break</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem', display: 'block' }}>
                When present, how long does it last?
              </label>
              <select
                className="form-select"
                value={formData.episode_duration}
                onChange={(e) => handleChange('episode_duration', e.target.value)}
              >
                <option value="">Select episode duration...</option>
                <option value="Seconds to minutes">Seconds to minutes</option>
                <option value="Hours (less than a day)">A few hours</option>
                <option value="1 to 3 days">1 to 3 days</option>
                <option value="Weeks or continuous">Weeks or continuous</option>
                <option value="Varies widely">Varies widely</option>
              </select>
            </div>
          </div>

          {/* Question 6: Has frequency or duration changed? */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.4rem', display: 'block' }}>
              Has the duration or frequency changed over time?
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {[
                { id: 'Becoming more frequent/longer', label: 'Increasing' },
                { id: 'Stable pattern', label: 'Stable' },
                { id: 'Decreasing', label: 'Decreasing' },
                { id: 'Unpredictable', label: 'Unpredictable' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  className={`btn btn-sm ${formData.duration_change === opt.id ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.8rem' }}
                  onClick={() => handleChange('duration_change', opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Optional notes */}
          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem', display: 'block' }}>
              Additional onset notes (optional):
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g., Noticeable especially after morning awakening"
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
                <Check size={16} /> Save Duration Details
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
