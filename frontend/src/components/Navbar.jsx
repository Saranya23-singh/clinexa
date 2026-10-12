import React from 'react';
import { useScreening } from '../context/ScreeningContext';
import { Activity, ShieldCheck, Stethoscope, Info, FileText } from 'lucide-react';

export default function Navbar() {
  const { currentView, setCurrentView, resetScreening } = useScreening();

  const handleStartNew = () => {
    resetScreening();
    setCurrentView('screening');
  };

  return (
    <>
      <div className="disclaimer-banner">
        ⚠️ ACADEMIC CLINICAL DECISION-SUPPORT PROTOTYPE — NOT FOR DEFINITIVE DIAGNOSIS OR DIRECT PATIENT TREATMENT
      </div>
      <header className="navbar">
        <div className="navbar-inner">
          <a 
            href="#home" 
            className="brand-logo"
            onClick={(e) => { e.preventDefault(); setCurrentView('landing'); }}
          >
            <div className="brand-icon">
              <Activity size={22} />
            </div>
            <div>
              <span className="brand-title">CLINEXA</span>
              <span className="brand-tag" style={{ marginLeft: '8px' }}>Rare Disease Screening</span>
            </div>
          </a>

          <nav>
            <ul className="nav-links">
              <li>
                <span 
                  className={`nav-link ${currentView === 'landing' ? 'active' : ''}`}
                  onClick={() => setCurrentView('landing')}
                >
                  Home
                </span>
              </li>
              <li>
                <span 
                  className={`nav-link ${currentView === 'screening' ? 'active' : ''}`}
                  onClick={() => setCurrentView('screening')}
                >
                  Screening Workflow
                </span>
              </li>
              <li>
                <span 
                  className={`nav-link ${currentView === 'clinician' ? 'active' : ''}`}
                  onClick={() => setCurrentView('clinician')}
                >
                  Clinician Review
                </span>
              </li>
              <li>
                <span 
                  className={`nav-link ${currentView === 'how-it-works' ? 'active' : ''}`}
                  onClick={() => setCurrentView('how-it-works')}
                >
                  Architecture & Method
                </span>
              </li>
              <li>
                <span 
                  className={`nav-link ${currentView === 'privacy' ? 'active' : ''}`}
                  onClick={() => setCurrentView('privacy')}
                >
                  Privacy & Safety
                </span>
              </li>
              <li>
                <button className="nav-btn-primary" onClick={handleStartNew}>
                  <Stethoscope size={16} />
                  Start Screening
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </header>
    </>
  );
}
