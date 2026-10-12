import React, { createContext, useContext, useState, useEffect } from 'react';
import { screenPatient, analyzeNLP } from '../api/clinexaApi';

const ScreeningContext = createContext();

const INITIAL_DEMO_HISTORY = [
  {
    id: 'CLX-001',
    date: '2026-08-20',
    status: 'NO_SIGNIFICANT_RARE_DISEASE_PATTERN',
    age: 65,
    sex: 'Male',
    narrative: 'I am 65 years old and have knee pain when walking and occasional lower back pain.',
    phenotypeCount: 2,
    topCandidate: 'None (Nonspecific common symptoms)'
  },
  {
    id: 'CLX-002',
    date: '2026-08-20',
    status: 'POTENTIAL_RARE_DISEASE_PATTERN',
    age: 12,
    sex: 'Female',
    narrative: 'Child with progressive spasticity in legs, seizures, macrocephaly, and severe intellectual disability.',
    phenotypeCount: 4,
    topCandidate: 'Macrocephaly-spastic paraplegia-dysmorphism syndrome (ORPHA:2429)'
  }
];

export function ScreeningProvider({ children }) {
  // Navigation / View state
  const [currentView, setCurrentView] = useState('landing'); // 'landing', 'screening', 'report', 'clinician', 'how-it-works', 'privacy'
  const [currentStep, setCurrentStep] = useState(1);         // 1: Patient, 2: Symptoms, 3: Extraction Review, 4: Loading, 5: Results, 6: Evidence

  // Form & NLP State
  const [patientInfo, setPatientInfo] = useState({
    age: '',
    sex: '',
    onset_age: '',
    duration_months: '',
    progression: '',
    severity: '',
    family_history: ''
  });
  
  const [clinicalText, setClinicalText] = useState('');
  const [nlpResult, setNlpResult] = useState(null);
  const [screeningResult, setScreeningResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState(null);

  // Local Demo History (stored in localStorage)
  const [localHistory, setLocalHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('clinexa_demo_history');
      return saved ? JSON.parse(saved) : INITIAL_DEMO_HISTORY;
    } catch (e) {
      return INITIAL_DEMO_HISTORY;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('clinexa_demo_history', JSON.stringify(localHistory));
    } catch (e) {
      // Ignore storage errors
    }
  }, [localHistory]);

  const addHistorySession = (session) => {
    setLocalHistory(prev => [session, ...prev]);
  };

  const deleteHistorySession = (id) => {
    setLocalHistory(prev => prev.filter(s => s.id !== id));
  };

  // Reset screening workflow
  const resetScreening = () => {
    setPatientInfo({
      age: '',
      sex: '',
      onset_age: '',
      duration_months: '',
      progression: '',
      severity: '',
      family_history: ''
    });
    setClinicalText('');
    setNlpResult(null);
    setScreeningResult(null);
    setError(null);
    setCurrentStep(1);
  };

  // Step 1 -> Step 2 -> Step 3: Run Phase 4 NLP Analysis
  const runNLP = async (textToUse = clinicalText, infoToUse = patientInfo) => {
    setIsAnalyzing(true);
    setError(null);
    try {
      const result = await analyzeNLP(textToUse, infoToUse);
      setNlpResult(result);
      setCurrentStep(3); // Move to Extraction Review screen
    } catch (err) {
      console.error('NLP Extraction Error:', err);
      setError(err.message || 'Failed to extract clinical findings from narrative.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Step 3 -> Step 4 -> Step 5: Run Full Rare-Disease Screening Engine
  const runScreening = async (textToScreen = clinicalText, infoToUse = patientInfo) => {
    setIsAnalyzing(true);
    setError(null);
    setCurrentStep(4); // Stage-based loading indicator

    try {
      const response = await screenPatient(textToScreen, infoToUse);
      setScreeningResult(response);
      
      // Save session to Local Demo History
      const sessionCount = localHistory.length + 1;
      const newSession = {
        id: `CLX-${String(sessionCount).padStart(3, '0')}`,
        date: new Date().toISOString().split('T')[0],
        status: response.screening_status,
        age: infoToUse.age || 'Not specified',
        sex: infoToUse.sex || 'Not specified',
        narrative: textToScreen,
        phenotypeCount: response.evidence_summary?.active_present_phenotypes || 0,
        topCandidate: response.candidates && response.candidates.length > 0 
          ? `${response.candidates[0].name} (${response.candidates[0].disease_id})` 
          : 'None (Common pattern)',
        resultPayload: response,
        patientInfo: infoToUse
      };
      
      addHistorySession(newSession);
      setCurrentStep(5); // Move to Screening Results
    } catch (err) {
      console.error('Screening Error:', err);
      setError(err.message || 'Failed to complete rare-disease screening analysis.');
      setCurrentStep(3); // Step back to Extraction Review on error
    } finally {
      setIsAnalyzing(false);
    }
  };

  const value = {
    currentView,
    setCurrentView,
    currentStep,
    setCurrentStep,
    patientInfo,
    setPatientInfo,
    clinicalText,
    setClinicalText,
    nlpResult,
    setNlpResult,
    screeningResult,
    setScreeningResult,
    isAnalyzing,
    error,
    setError,
    resetScreening,
    runNLP,
    runScreening,
    localHistory,
    deleteHistorySession
  };

  return (
    <ScreeningContext.Provider value={value}>
      {children}
    </ScreeningContext.Provider>
  );
}

export function useScreening() {
  const context = useContext(ScreeningContext);
  if (!context) {
    throw new Error('useScreening must be used within a ScreeningProvider');
  }
  return context;
}
