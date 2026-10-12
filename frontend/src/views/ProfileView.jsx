import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useScreening } from '../context/ScreeningContext';
import { listScreeningSessions, getSymptomsTimeline } from '../api/clinexaApi';
import {
  User,
  Shield,
  Download,
  Trash2,
  CheckCircle,
  AlertCircle,
  Lock,
  Mail,
  Calendar,
  FileText
} from 'lucide-react';

export default function ProfileView() {
  const { user, updateProfile, deleteAccount, logout, openAuthModal, isAuthenticated } = useAuth();
  const { setCurrentView } = useScreening();

  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [age, setAge] = useState(user?.age || '');
  const [sex, setSex] = useState(user?.sex || '');
  const [clinicalContext, setClinicalContext] = useState(user?.clinical_context || '');
  const [familyHistory, setFamilyHistory] = useState(user?.family_history || '');
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isAuthenticated) {
    return (
      <div className="card text-center" style={{ padding: '3.5rem 2rem' }}>
        <User size={48} className="text-primary" style={{ margin: '0 auto 1rem' }} />
        <h2>Sign In to Manage Your Profile</h2>
        <p className="text-muted" style={{ maxWidth: '440px', margin: '0.5rem auto 1.5rem' }}>
          Personalize your clinical context and manage your account privacy settings.
        </p>
        <button type="button" className="btn btn-primary" onClick={() => openAuthModal('login')}>
          Sign In
        </button>
      </div>
    );
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      await updateProfile({
        display_name: displayName.trim(),
        age: age ? parseInt(age) : null,
        sex: sex || null,
        clinical_context: clinicalContext.trim() || null,
        family_history: familyHistory.trim() || null
      });
      setSuccessMsg('Profile details successfully updated in secure database.');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportData = async () => {
    try {
      const [sessions, symptoms] = await Promise.all([
        listScreeningSessions(100),
        getSymptomsTimeline()
      ]);

      const exportBundle = {
        exportDate: new Date().toISOString(),
        user: {
          id: user.id,
          email: user.email,
          display_name: user.display_name,
          age: user.age,
          sex: user.sex,
          clinical_context: user.clinical_context,
          family_history: user.family_history
        },
        screeningSessions: sessions,
        symptomsTimeline: symptoms,
        disclaimer: "Clinexa is an academic research prototype. Not a certified diagnostic record."
      };

      const blob = new Blob([JSON.stringify(exportBundle, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Clinexa_Health_Export_${user.id.slice(0, 8)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Could not export health records: ' + err.message);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmation = window.prompt(
      'Are you sure you want to PERMANENTLY delete your account and all associated health records?\n\nType "DELETE" to confirm:'
    );
    if (confirmation === 'DELETE') {
      try {
        await deleteAccount();
        alert('Your account and records have been permanently erased.');
        setCurrentView('landing');
      } catch (err) {
        alert('Failed to delete account: ' + err.message);
      }
    }
  };

  return (
    <div className="profile-page-container">
      <div className="page-header card">
        <div className="header-title-row">
          <div>
            <div className="badge badge-subtle">
              <Shield size={14} />
              <span>ACCOUNT & PRIVACY</span>
            </div>
            <h1>Personal Clinical Profile & Settings</h1>
            <p className="text-muted">
              Configure personal demographic context and control your privacy and health record partitions.
            </p>
          </div>
        </div>
      </div>

      <div className="profile-grid-2">
        {/* Left Column: Personal Context Form */}
        <section className="card">
          <h3>Demographic & Clinical Context</h3>
          <p className="text-muted" style={{ marginBottom: '1.25rem' }}>
            Providing demographic context improves accuracy when evaluating age-of-onset compatibility for rare disease candidates.
          </p>

          {successMsg && (
            <div className="alert-box alert-success" style={{ marginBottom: '1rem' }}>
              <CheckCircle size={18} />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="alert-box alert-error" style={{ marginBottom: '1rem' }}>
              <AlertCircle size={18} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="profile-form">
            <div className="form-group">
              <label htmlFor="prof-email">Email Address</label>
              <div className="input-with-icon">
                <Mail size={16} className="input-icon" />
                <input id="prof-email" type="email" value={user?.email || ''} disabled className="input-disabled" />
              </div>
              <small className="text-muted">Email is permanent and used for encrypted session authentication.</small>
            </div>

            <div className="form-group">
              <label htmlFor="prof-name">Full Name / Preferred Display Name *</label>
              <div className="input-with-icon">
                <User size={16} className="input-icon" />
                <input
                  id="prof-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="prof-age">Age (Years)</label>
                <input
                  id="prof-age"
                  type="number"
                  min="0"
                  max="120"
                  placeholder="e.g. 34"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="prof-sex">Biological Sex</label>
                <select id="prof-sex" value={sex} onChange={(e) => setSex(e.target.value)}>
                  <option value="">Select...</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other / Prefer not to say</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="prof-clinical">Relevant Medical History & Baseline Conditions</label>
              <textarea
                id="prof-clinical"
                rows={3}
                placeholder="e.g. No chronic metabolic disorders, history of childhood asthma..."
                value={clinicalContext}
                onChange={(e) => setClinicalContext(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="prof-family">Hereditary / Family Medical History</label>
              <textarea
                id="prof-family"
                rows={3}
                placeholder="e.g. Maternal aunt with early-onset Parkinsonism, paternal cousin with unexplained angioedema..."
                value={familyHistory}
                onChange={(e) => setFamilyHistory(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              {isSaving ? 'Saving Changes...' : 'Save Profile Changes'}
            </button>
          </form>
        </section>

        {/* Right Column: Privacy, Data Export & Security */}
        <div className="profile-security-col">
          <section className="card">
            <h3>Privacy & Data Portability</h3>
            <p className="text-muted" style={{ marginBottom: '1.25rem' }}>
              You maintain total ownership over your clinical screening records and symptom timelines.
            </p>

            <div className="security-action-box">
              <div className="action-icon text-secondary">
                <Download size={22} />
              </div>
              <div className="action-content">
                <strong>Export My Health Data</strong>
                <p>Download a complete JSON export of all your screening sessions, observations, and symptom records.</p>
                <button type="button" className="btn btn-outline btn-sm" onClick={handleExportData}>
                  Export JSON Bundle
                </button>
              </div>
            </div>

            <div className="security-action-box" style={{ marginTop: '1rem' }}>
              <div className="action-icon text-primary">
                <Lock size={22} />
              </div>
              <div className="action-content">
                <strong>Data Encryption & Partitioning</strong>
                <p>Your records are isolated to your authenticated account partition in local storage.</p>
              </div>
            </div>
          </section>

          <section className="card card-danger-zone">
            <h3 className="text-danger">Danger Zone</h3>
            <p className="text-muted" style={{ marginBottom: '1rem' }}>
              Permanently erase your account, all screening records, symptom logs, and PDF history. This action cannot be reversed.
            </p>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={handleDeleteAccount}
            >
              <Trash2 size={16} /> Delete Account & Erase Records
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
