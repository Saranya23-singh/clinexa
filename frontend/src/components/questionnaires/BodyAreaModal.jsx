import React, { useState } from 'react';
import { X, MapPin, Check, Trash2, Search } from 'lucide-react';

const BODY_AREAS = [
  'Head and face',
  'Eyes',
  'Ears',
  'Mouth and throat',
  'Neck',
  'Chest',
  'Abdomen',
  'Pelvis',
  'Back and spine',
  'Shoulders and arms',
  'Hands and fingers',
  'Hips and legs',
  'Feet and toes',
  'Skin',
  'Multiple body areas',
  'Other / not sure',
];

export default function BodyAreaModal({ isOpen, onClose, onSave, onClear, initialData }) {
  const [selectedAreas, setSelectedAreas] = useState(() => initialData?.areas || []);
  const [searchFilter, setSearchFilter] = useState('');
  const [laterality, setLaterality] = useState(() => initialData?.laterality || '');
  const [distribution, setDistribution] = useState(() => initialData?.distribution || '');
  const [radiation, setRadiation] = useState(() => initialData?.radiation || '');
  const [radiationTarget, setRadiationTarget] = useState(() => initialData?.radiation_target || '');
  const [locationPrecision, setLocationPrecision] = useState(() => initialData?.location_precision || '');
  const [notes, setNotes] = useState(() => initialData?.notes || '');

  if (!isOpen) return null;

  const toggleArea = (area) => {
    setSelectedAreas(prev => {
      if (prev.includes(area)) {
        return prev.filter(a => a !== area);
      } else {
        return [...prev, area];
      }
    });
  };

  const handleSave = (e) => {
    e.preventDefault();
    onSave({
      areas: selectedAreas,
      laterality,
      distribution,
      radiation,
      radiation_target: radiation === 'Yes' ? radiationTarget : '',
      location_precision: locationPrecision,
      notes,
    });
    onClose();
  };

  const handleClear = () => {
    if (onClear) onClear();
    onClose();
  };

  const filteredAreas = BODY_AREAS.filter(a => 
    a.toLowerCase().includes(searchFilter.toLowerCase().trim())
  );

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
        maxWidth: '700px',
        width: '100%',
        maxHeight: '90vh',
        overflowY: 'auto',
        padding: '2rem',
        borderRadius: 'var(--radius-lg)',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.1)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{ backgroundColor: '#fef3c7', padding: '0.5rem', borderRadius: 'var(--radius-sm)', color: '#d97706' }}>
              <MapPin size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-primary)', margin: 0 }}>
                Affected Body Area & Anatomical Context
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                Select body locations, laterality, distribution, and radiating patterns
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
          {/* Question 1: Body area selector */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <label className="form-label" style={{ fontWeight: 600, fontSize: '0.9rem', margin: 0 }}>
                Which body area(s) are affected? (Select all that apply)
              </label>
              {selectedAreas.length > 0 && (
                <span style={{ fontSize: '0.8rem', color: 'var(--color-primary)', fontWeight: 600 }}>
                  {selectedAreas.length} selected
                </span>
              )}
            </div>

            {/* Search Filter */}
            <div style={{ position: 'relative', marginBottom: '0.75rem' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Search body areas (e.g., eyes, back, skin)..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                style={{ paddingLeft: '2.25rem', fontSize: '0.85rem' }}
              />
              <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            </div>

            {/* Chips grid */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', maxHeight: '160px', overflowY: 'auto', padding: '0.25rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
              {filteredAreas.map(area => {
                const isSelected = selectedAreas.includes(area);
                return (
                  <button
                    key={area}
                    type="button"
                    className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ fontSize: '0.8rem', padding: '0.35rem 0.65rem' }}
                    onClick={() => toggleArea(area)}
                  >
                    {isSelected && <Check size={12} style={{ marginRight: '0.25rem' }} />}
                    {area}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question 2: Laterality */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.4rem', display: 'block' }}>
              Which side is affected (laterality)?
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.4rem' }}>
              {[
                { id: 'Left side', label: 'Left' },
                { id: 'Right side', label: 'Right' },
                { id: 'Both sides (bilateral)', label: 'Both (bilateral)' },
                { id: 'Central / Midline', label: 'Midline' },
                { id: 'Unknown / Not applicable', label: 'Unknown' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  className={`btn btn-sm ${laterality === opt.id ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.2rem', textAlign: 'center' }}
                  onClick={() => setLaterality(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Question 3: Distribution */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.4rem', display: 'block' }}>
              Is the symptom localized or spread across an area?
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
              {[
                { id: 'Localized to a discrete spot', label: 'Localized / Discrete' },
                { id: 'Spread across a regional area', label: 'Spread / Regional' },
                { id: 'Generalized across the body', label: 'Generalized' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  className={`btn btn-sm ${distribution === opt.id ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.8rem' }}
                  onClick={() => setDistribution(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Question 4: Radiation */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.4rem', display: 'block' }}>
              Does it radiate or shoot to another body area?
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: radiation === 'Yes' ? '0.5rem' : 0 }}>
              {[
                { id: 'Yes', label: 'Yes, radiates' },
                { id: 'No', label: 'No radiation' },
                { id: 'Not sure', label: 'Not sure' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  className={`btn btn-sm ${radiation === opt.id ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.8rem' }}
                  onClick={() => setRadiation(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {radiation === 'Yes' && (
              <input
                type="text"
                className="form-input animate-fade-in"
                placeholder="Where does it radiate to? (e.g., down the left arm, into the lower back)"
                value={radiationTarget}
                onChange={(e) => setRadiationTarget(e.target.value)}
                style={{ fontSize: '0.85rem', marginTop: '0.4rem' }}
              />
            )}
          </div>

          {/* Question 5: Exact vs Approximate Location */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.4rem', display: 'block' }}>
              Is the location exact or approximate?
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
              {[
                { id: 'Exact pinpoint spot', label: 'Exact pinpoint spot' },
                { id: 'Approximate region', label: 'Approximate region' },
                { id: 'Variable / Migrating between areas', label: 'Variable / Migrating' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  className={`btn btn-sm ${locationPrecision === opt.id ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.8rem' }}
                  onClick={() => setLocationPrecision(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Additional notes */}
          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem', display: 'block' }}>
              Additional anatomical notes (optional):
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g., Affects primarily small joints of the fingers, sparing thumbs"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
                <Check size={16} /> Save Body Area Details
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
