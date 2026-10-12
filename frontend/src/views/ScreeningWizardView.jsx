import React from 'react';
import { useScreening } from '../context/ScreeningContext';
import PatientInfoStep from '../components/PatientInfoStep';
import SymptomInputStep from '../components/SymptomInputStep';
import ExtractionReviewStep from '../components/ExtractionReviewStep';
import AnalysisLoadingStep from '../components/AnalysisLoadingStep';
import ScreeningResultsStep from '../components/ScreeningResultsStep';
import EvidenceDetailsStep from '../components/EvidenceDetailsStep';

export default function ScreeningWizardView() {
  const { currentStep, setCurrentStep } = useScreening();

  const steps = [
    { num: 1, label: 'Patient Context' },
    { num: 2, label: 'Clinical Narrative' },
    { num: 3, label: 'Extraction Review' },
    { num: 4, label: 'Screening' },
    { num: 5, label: 'Results' },
    { num: 6, label: 'Evidence Explorer' }
  ];

  return (
    <div>
      {/* Stepper Navigation Header */}
      <div className="stepper" style={{ maxWidth: '960px', margin: '0 auto 2rem' }}>
        {steps.map(s => {
          const isActive = s.num === currentStep;
          const isCompleted = s.num < currentStep;

          return (
            <div 
              key={s.num} 
              className={`step-item ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
              style={{ cursor: isCompleted ? 'pointer' : 'default' }}
              onClick={() => { if (isCompleted) setCurrentStep(s.num); }}
            >
              <div className="step-circle">
                {isCompleted ? '✓' : s.num}
              </div>
              <span className="step-label">{s.label}</span>
            </div>
          );
        })}
      </div>

      {/* Render Active Wizard Step */}
      {currentStep === 1 && <PatientInfoStep />}
      {currentStep === 2 && <SymptomInputStep />}
      {currentStep === 3 && <ExtractionReviewStep />}
      {currentStep === 4 && <AnalysisLoadingStep />}
      {currentStep === 5 && <ScreeningResultsStep />}
      {currentStep === 6 && <EvidenceDetailsStep />}
    </div>
  );
}
