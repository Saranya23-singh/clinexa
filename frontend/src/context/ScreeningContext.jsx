import React, { createContext, useContext, useState, useEffect } from 'react';
import { screenPatient, analyzeNLP, saveScreeningSession } from '../api/clinexaApi';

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
  const [currentView, setCurrentView] = useState('landing'); // 'landing', 'screening', 'dashboard', 'history', 'symptoms', 'profile', 'report', 'clinician', 'how-it-works', 'privacy'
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
  const [questionnaires, setQuestionnaires] = useState({
    duration: null,
    progression: null,
    body_area: null,
    family_history: null,
  });
  const [clarifyingQuestions, setClarifyingQuestions] = useState([]);
  const [clarifyingResponses, setClarifyingResponses] = useState([]);
  const [nlpResult, setNlpResult] = useState(null);
  const [screeningResult, setScreeningResult] = useState(null);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState(null);

  // Questionnaire helpers
  const updateQuestionnaire = (section, data) => {
    setQuestionnaires(prev => ({
      ...prev,
      [section]: data
    }));
  };

  const clearQuestionnaire = (section) => {
    setQuestionnaires(prev => ({
      ...prev,
      [section]: null
    }));
  };

  // Clarifying response helpers
  const recordClarifyingResponse = (responseItem) => {
    setClarifyingResponses(prev => {
      const filtered = prev.filter(r => r.question_id !== responseItem.question_id);
      return [...filtered, responseItem];
    });
  };

  // Local Demo History (stored in localStorage fallback)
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
    setQuestionnaires({
      duration: null,
      progression: null,
      body_area: null,
      family_history: null,
    });
    setClarifyingQuestions([]);
    setClarifyingResponses([]);
    setNlpResult(null);
    setScreeningResult(null);
    setActiveSessionId(null);
    setError(null);
    setCurrentStep(1);
  };

  // Load a historical session from database or history view
  const loadHistoricalSession = (session) => {
    if (!session) return;
    
    if (session.patient_context || session.patientInfo) {
      setPatientInfo(session.patient_context || session.patientInfo || {});
    }
    if (session.narrative) {
      setClinicalText(session.narrative);
    }
    if (session.questionnaires) {
      setQuestionnaires(session.questionnaires);
    }
    if (session.clarifying_responses) {
      setClarifyingResponses(session.clarifying_responses);
    }
    
    // Construct screening result payload
    const payload = session.result_payload || session.resultPayload || {
      screening_status: session.status,
      status_message: session.status_message || (session.status === 'POTENTIAL_RARE_DISEASE_PATTERN' ? 'Potential Rare-Disease Pattern Identified' : 'No Significant Rare-Disease Pattern Detected'),
      status_reason: session.status_reason || 'Retrieved from saved clinical records archive.',
      patient_observations: session.observations || [],
      candidates: session.candidates || [],
      common_differentials: session.common_differentials || [],
      doctor_preparation: session.doctor_prep || null,
      evidence_summary: {
        active_present_phenotypes: (session.observations || []).filter(o => o.status === 'PRESENT' || o.status === 'NORMALIZED').length,
        negated_phenotypes: (session.observations || []).filter(o => o.status === 'ABSENT').length
      }
    };
    
    setScreeningResult(payload);
    setActiveSessionId(session.id || null);
    setCurrentView('screening');
    setCurrentStep(6); // Jump directly to Results
  };

  // Step 1 -> Step 2 -> Step 3: Run Phase 4 NLP Analysis
  const runNLP = async (textToUse = clinicalText, infoToUse = patientInfo) => {
    if (isAnalyzing) return;

    const trimmedText = (textToUse || '').trim();
    if (trimmedText.length < 5) {
      setError('Please provide a clinical narrative with at least 5 characters before extracting findings.');
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const result = await analyzeNLP(trimmedText, infoToUse);
      if (!result || typeof result !== 'object') {
        throw new Error('Received an invalid extraction response from clinical NLP service.');
      }
      
      // Ensure observations array exists
      if (!Array.isArray(result.observations)) {
        result.observations = [];
      }
      if (!result.patient_context || typeof result.patient_context !== 'object') {
        result.patient_context = {};
      }

      setNlpResult(result);
      setCurrentStep(3); // Advance to Extraction Review screen
    } catch (err) {
      console.error('NLP Extraction Error:', err);
      setError(err.message || 'Failed to extract clinical findings from narrative. Please retry.');
      // Keep narrative intact so user can edit or retry
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Run Full Screening Engine with Questionnaires & Clarifying Responses
  const runScreening = async (
    textToScreen = clinicalText, 
    infoToUse = patientInfo,
    questionnairesToUse = questionnaires,
    clarifyingResponsesToUse = clarifyingResponses
  ) => {
    if (isAnalyzing) return;

    setIsAnalyzing(true);
    setError(null);
    setCurrentStep(5); // Stage-based loading indicator

    try {
      const response = await screenPatient(
        textToScreen, 
        infoToUse, 
        questionnairesToUse, 
        clarifyingResponsesToUse
      );
      setScreeningResult(response);
      
      // Auto-save session to backend database
      let backendSessionId = null;
      try {
        const saved = await saveScreeningSession({
          status: response.screening_status,
          status_message: response.status_message,
          status_reason: response.status_reason,
          narrative: textToScreen,
          patient_context: infoToUse,
          observations: response.patient_observations || [],
          candidates: response.candidates || [],
          questionnaires: questionnairesToUse,
          clarifying_responses: clarifyingResponsesToUse,
          common_differentials: response.common_differentials || [],
          doctor_prep: response.doctor_preparation || null,
          result_payload: response
        });
        if (saved && saved.id) {
          backendSessionId = saved.id;
          setActiveSessionId(saved.id);
        }
      } catch (saveErr) {
        console.warn('Auto-save to backend database failed or guest mode:', saveErr);
      }

      // Save session to Local Demo History
      const sessionCount = localHistory.length + 1;
      const assignedId = backendSessionId || `CLX-${String(sessionCount).padStart(3, '0')}`;
      const newSession = {
        id: assignedId,
        date: new Date().toISOString().split('T')[0],
        status: response.screening_status,
        age: infoToUse.age || 'Not specified',
        sex: infoToUse.sex || 'Not specified',
        narrative: textToScreen,
        questionnaires: questionnairesToUse,
        clarifying_responses: clarifyingResponsesToUse,
        phenotypeCount: response.evidence_summary?.active_present_phenotypes || 0,
        topCandidate: response.candidates && response.candidates.length > 0 
          ? `${response.candidates[0].name} (${response.candidates[0].disease_id})` 
          : 'None (Common pattern)',
        resultPayload: response,
        patientInfo: infoToUse
      };
      
      addHistorySession(newSession);
      setCurrentStep(6); // Move to Screening Results
    } catch (err) {
      console.error('Screening Error:', err);
      setError(err.message || 'Failed to complete rare-disease screening analysis.');
      setCurrentStep(4); // Step back to Clarifying Questions on error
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
    questionnaires,
    setQuestionnaires,
    updateQuestionnaire,
    clearQuestionnaire,
    clarifyingQuestions,
    setClarifyingQuestions,
    clarifyingResponses,
    setClarifyingResponses,
    recordClarifyingResponse,
    nlpResult,
    setNlpResult,
    screeningResult,
    setScreeningResult,
    activeSessionId,
    setActiveSessionId,
    isAnalyzing,
    error,
    setError,
    localHistory,
    addHistorySession,
    deleteHistorySession,
    resetScreening,
    loadHistoricalSession,
    runNLP,
    runScreening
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
