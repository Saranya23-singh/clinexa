import React, { useState } from 'react';
import { X, Users, Check, Trash2, ShieldAlert } from 'lucide-react';

export default function FamilyHistoryModal({ isOpen, onClose, onSave, onClear, initialData }) {
  const [hasRelative, setHasRelative] = useState(() => initialData?.has_relative || '');
  const [relativeRelation, setRelativeRelation] = useState(() => initialData?.relative_relation || '');
  const [relativeOnsetAge, setRelativeOnsetAge] = useState(() => initialData?.relative_onset_age || '');
  const [knownDiagnosis, setKnownDiagnosis] = useState(() => initialData?.known_diagnosis || '');
  const [confirmationStatus, setConfirmationStatus] = useState(() => initialData?.confirmation_status || '');
  const [explanation, setExplanation] = useState(() => initialData?.explanation || '');

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    onSave({
      has_relative: hasRelative,
      relative_relation: hasRelative === 'Yes' ? relativeRelation : '',
      relative_onset_age: hasRelative === 'Yes' ? relativeOnsetAge : '',
      known_diagnosis: hasRelative === 'Yes' ? knownDiagnosis : '',
      confirmation_status: hasRelative === 'Yes' ? confirmationStatus : '',
      explanation,
    });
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
            <div style={{ backgroundColor: '#f3e8ff', padding: '0.5rem', borderRadius: 'var(--radius-sm)', color: '#7e22ce' }}>
              <Users size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-primary)', margin: 0 }}>
                Family Clinical History Questionnaire
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                Biological relatives context (tracked separately from your personal symptoms)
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

        {/* Clinical distinction guidance alert */}
        <div style={{ backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 'var(--radius-sm)', padding: '0.75rem 1rem', marginBottom: '1.25rem', display: 'flex', gap: '0.6rem', alignItems: 'flex-start' }}>
          <ShieldAlert size={18} style={{ color: '#2563eb', flexShrink: 0, marginTop: '2px' }} />
          <p style={{ margin: 0, fontSize: '0.8rem', color: '#1e40af', lineHeight: '1.4' }}>
            <strong>Clinical Safety Protocol:</strong> Family history findings are recorded separately and do not prove or confirm a hereditary or genetic condition. They provide genealogical context for clinical differential assessment.
          </p>
        </div>

        <form onSubmit={handleSave}>
          {/* Question 1: Has biological relative experienced similar symptoms? */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.4rem', display: 'block' }}>
              Has a biological relative experienced similar symptoms or diagnosed health conditions?
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem' }}>
              {[
                { id: 'Yes', label: 'Yes, known family history' },
                { id: 'No known family history', label: 'No known family history' },
                { id: 'Unknown', label: 'Unknown / Uncertain' },
                { id: 'Prefer not to answer', label: 'Prefer not to answer' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  className={`btn ${hasRelative === opt.id ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.85rem', padding: '0.5rem 0.6rem' }}
                  onClick={() => setHasRelative(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Conditional questions if Yes */}
          {hasRelative === 'Yes' && (
            <div className="animate-fade-in" style={{ backgroundColor: '#f8fafc', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', marginBottom: '1.25rem' }}>
              {/* Which relative? */}
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem', display: 'block' }}>
                  Which biological relative(s) were affected?
                </label>
                <select
                  className="form-select"
                  value={relativeRelation}
                  onChange={(e) => setRelativeRelation(e.target.value)}
                >
                  <option value="">Select relationship...</option>
                  <option value="Mother">Mother</option>
                  <option value="Father">Father</option>
                  <option value="Sibling (brother/sister)">Sibling (brother or sister)</option>
                  <option value="Child (son/daughter)">Child (son or daughter)</option>
                  <option value="Maternal relative (aunt, uncle, grandparent)">Maternal relative (aunt, uncle, grandparent)</option>
                  <option value="Paternal relative (aunt, uncle, grandparent)">Paternal relative (aunt, uncle, grandparent)</option>
                  <option value="Multiple biological relatives">Multiple relatives across generations</option>
                  <option value="Other biological relative">Other biological relative</option>
                </select>
              </div>

              {/* Approximate onset age of relative */}
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem', display: 'block' }}>
                  Approximate age when relative's symptoms began (optional):
                </label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g., Around age 40, or during adolescence"
                  value={relativeOnsetAge}
                  onChange={(e) => setRelativeOnsetAge(e.target.value)}
                />
              </div>

              {/* Known formal diagnosis */}
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem', display: 'block' }}>
                  Known diagnosed disease or syndrome in family (if any):
                </label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g., Rheumatoid arthritis, Charcot-Marie-Tooth, Migraine, or Unknown"
                  value={knownDiagnosis}
                  onChange={(e) => setKnownDiagnosis(e.target.value)}
                />
              </div>

              {/* Confirmation status */}
              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.4rem', display: 'block' }}>
                  Is this family information medically confirmed or uncertain?
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.4rem' }}>
                  {[
                    { id: 'Medically confirmed / Genetic test', label: 'Medically Confirmed' },
                    { id: 'Reported / Suspected by family', label: 'Reported / Suspected' },
                    { id: 'Uncertain / Incomplete details', label: 'Uncertain' },
                  ].map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`btn btn-sm ${confirmationStatus === opt.id ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ fontSize: '0.75rem', padding: '0.4rem 0.2rem', textAlign: 'center' }}
                      onClick={() => setConfirmationStatus(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Optional explanation */}
          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem', display: 'block' }}>
              Additional family notes or context (optional):
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g., Maternal grandmother had severe joint deformities in fingers"
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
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
                <Check size={16} /> Save Family Details
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
