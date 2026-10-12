import React, { useState } from 'react';
import { useScreening } from '../context/ScreeningContext';
import { User, HelpCircle, ArrowRight, Info } from 'lucide-react';

export default function PatientInfoStep() {
  const { patientInfo, setPatientInfo, setCurrentStep } = useScreening();
  const [formErrors, setFormErrors] = useState({});
  const [showTooltip, setShowTooltip] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setPatientInfo(prev => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const validateAndProceed = (e) => {
    e.preventDefault();
    const errors = {};

    if (patientInfo.age_years !== '' && patientInfo.age_years !== null) {
      const age = parseInt(patientInfo.age_years);
      if (isNaN(age) || age < 0 || age > 120) {
        errors.age_years = 'Please enter a valid age between 0 and 120.';
      }
    }

    if (patientInfo.onset_age_years !== '' && patientInfo.onset_age_years !== null) {
      const onset = parseInt(patientInfo.onset_age_years);
      const age = parseInt(patientInfo.age_years);
      if (isNaN(onset) || onset < 0 || onset > 120) {
        errors.onset_age_years = 'Please enter a valid onset age.';
      } else if (!isNaN(age) && onset > age) {
        errors.onset_age_years = 'Onset age cannot be greater than current age.';
      }
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setCurrentStep(2); // Proceed to Symptom Description Step
  };

  return (
    <div className="card animate-fade-in" style={{ maxWidth: '720px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem' }}>
        <div style={{ width: '42px', height: '42px', borderRadius: '10px', backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <User size={22} />
        </div>
        <div>
          <h2 style={{ fontSize: '1.4rem' }}>Patient Clinical Information</h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            Providing demographic & temporal context improves rare-disease age-of-onset compatibility matching.
          </p>
        </div>
      </div>

      <form onSubmit={validateAndProceed}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
          {/* Age */}
          <div className="form-group">
            <label className="form-label">
              Patient Current Age (Years)
              <span className="tooltip-icon" onClick={() => setShowTooltip(showTooltip === 'age' ? null : 'age')}>
                <HelpCircle size={16} />
              </span>
            </label>
            <input
              type="number"
              name="age_years"
              className="form-input"
              placeholder="e.g. 35"
              value={patientInfo.age_years}
              onChange={handleChange}
              min="0"
              max="120"
            />
            {formErrors.age_years && <p style={{ color: '#dc2626', fontSize: '0.8rem' }}>{formErrors.age_years}</p>}
            {showTooltip === 'age' && (
              <div style={{ backgroundColor: 'var(--color-primary-light)', padding: '0.5rem 0.75rem', borderRadius: '6px', fontSize: '0.8rem', color: 'var(--color-primary)' }}>
                <strong>Why ask age?</strong> Many rare genetic diseases manifest at characteristic developmental stages (congenital, pediatric, or adult onset).
              </div>
            )}
          </div>

          {/* Biological Sex */}
          <div className="form-group">
            <label className="form-label">
              Biological Sex
              <span className="tooltip-icon" onClick={() => setShowTooltip(showTooltip === 'sex' ? null : 'sex')}>
                <HelpCircle size={16} />
              </span>
            </label>
            <select
              name="sex"
              className="form-select"
              value={patientInfo.sex}
              onChange={handleChange}
            >
              <option value="">Select Sex (Optional)</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Intersex">Intersex</option>
              <option value="Unspecified">Prefer not to say</option>
            </select>
            {showTooltip === 'sex' && (
              <div style={{ backgroundColor: 'var(--color-primary-light)', padding: '0.5rem 0.75rem', borderRadius: '6px', fontSize: '0.8rem', color: 'var(--color-primary)' }}>
                <strong>Why ask sex?</strong> Certain rare disorders are X-linked or show sex-specific penetrance patterns.
              </div>
            )}
          </div>

          {/* Age of Onset */}
          <div className="form-group">
            <label className="form-label">
              Age of Symptom Onset (Years)
              <span className="tooltip-icon" onClick={() => setShowTooltip(showTooltip === 'onset' ? null : 'onset')}>
                <HelpCircle size={16} />
              </span>
            </label>
            <input
              type="number"
              name="onset_age_years"
              className="form-input"
              placeholder="e.g. 33 (Optional)"
              value={patientInfo.onset_age_years}
              onChange={handleChange}
              min="0"
              max="120"
            />
            {formErrors.onset_age_years && <p style={{ color: '#dc2626', fontSize: '0.8rem' }}>{formErrors.onset_age_years}</p>}
            {showTooltip === 'onset' && (
              <div style={{ backgroundColor: 'var(--color-primary-light)', padding: '0.5rem 0.75rem', borderRadius: '6px', fontSize: '0.8rem', color: 'var(--color-primary)' }}>
                <strong>Why ask onset age?</strong> Distinguishes childhood-onset genetic disorders from late-onset degenerative phenotypes.
              </div>
            )}
          </div>

          {/* Symptom Duration */}
          <div className="form-group">
            <label className="form-label">
              Symptom Duration (Months)
            </label>
            <input
              type="number"
              name="duration_months"
              className="form-input"
              placeholder="e.g. 24 for 2 years (Optional)"
              value={patientInfo.duration_months}
              onChange={handleChange}
              min="0"
            />
          </div>
        </div>

        {/* Family History */}
        <div className="form-group" style={{ marginTop: '0.5rem' }}>
          <label className="form-label">
            Known Family Medical History Notes
          </label>
          <input
            type="text"
            name="family_history_notes"
            className="form-input"
            placeholder="e.g. Mother had seizures; Father had early-onset muscle weakness (Optional)"
            value={patientInfo.family_history_notes}
            onChange={handleChange}
          />
          <p className="form-hint">
            Clinexa's NLP automatically segregates family history from active patient symptoms.
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2rem', paddingTop: '1.25rem', borderTop: '1px solid var(--color-border)' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-light)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Info size={14} /> All demographic fields are optional and treated confidentially.
          </span>
          <button type="submit" className="btn btn-primary">
            Next: Describe Symptoms
            <ArrowRight size={18} />
          </button>
        </div>
      </form>
    </div>
  );
}
