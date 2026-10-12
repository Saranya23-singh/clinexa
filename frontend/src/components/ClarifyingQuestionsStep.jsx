import React, { useState, useEffect } from 'react';
import { useScreening } from '../context/ScreeningContext';
import { fetchClarifyingQuestions } from '../api/clinexaApi';
import { HelpCircle, ArrowLeft, ArrowRight, CheckCircle2, SkipForward, AlertCircle, Sparkles, Loader2, Check } from 'lucide-react';

export default function ClarifyingQuestionsStep() {
  const {
    clinicalText,
    questionnaires,
    clarifyingQuestions,
    setClarifyingQuestions,
    clarifyingResponses,
    recordClarifyingResponse,
    setCurrentStep,
    runScreening,
    isAnalyzing
  } = useScreening();

  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [customDetail, setCustomDetail] = useState('');

  // Fetch clarifying questions on initial mount if not already populated
  useEffect(() => {
    let isMounted = true;
    async function loadQuestions() {
      if (clarifyingQuestions && clarifyingQuestions.length > 0) {
        return; // Already loaded
      }
      setIsLoadingQuestions(true);
      setLoadError(null);
      try {
        const answeredIds = clarifyingResponses.map(r => r.question_id);
        const data = await fetchClarifyingQuestions(clinicalText, questionnaires, answeredIds);
        if (isMounted) {
          if (Array.isArray(data) && data.length > 0) {
            setClarifyingQuestions(data);
          } else {
            setClarifyingQuestions([]);
          }
        }
      } catch (err) {
        console.warn('Clarifying questions fetch fallback:', err);
        if (isMounted) {
          // Graceful fallback - user can still proceed directly to screening
          setLoadError('Unable to generate automated follow-ups. You may proceed directly to screening.');
          setClarifyingQuestions([]);
        }
      } finally {
        if (isMounted) setIsLoadingQuestions(false);
      }
    }

    loadQuestions();
    return () => { isMounted = false; };
  }, [clinicalText, questionnaires]);

  // Sync selected answer when question index changes
  const currentQuestion = clarifyingQuestions[currentIndex] || null;

  useEffect(() => {
    if (currentQuestion) {
      const existing = clarifyingResponses.find(r => r.question_id === currentQuestion.id);
      if (existing) {
        setSelectedAnswer(existing.answer_value || '');
        setCustomDetail(existing.details || '');
      } else {
        setSelectedAnswer('');
        setCustomDetail('');
      }
    }
  }, [currentIndex, currentQuestion, clarifyingResponses]);

  const handleSaveAndNext = () => {
    if (!currentQuestion) return;

    if (selectedAnswer) {
      recordClarifyingResponse({
        question_id: currentQuestion.id,
        category: currentQuestion.category,
        answer_value: selectedAnswer,
        answer_type: selectedAnswer === "I don't know" || selectedAnswer === "Prefer not to answer" ? 'unspecified' : 'positive',
        details: customDetail.trim() || null,
      });
    }

    if (currentIndex < clarifyingQuestions.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      // Completed all questions — trigger screening
      runScreening();
    }
  };

  const handleSkip = () => {
    if (currentQuestion) {
      recordClarifyingResponse({
        question_id: currentQuestion.id,
        category: currentQuestion.category,
        answer_value: 'Skipped by user',
        answer_type: 'skipped',
        details: null,
      });
    }

    if (currentIndex < clarifyingQuestions.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      runScreening();
    }
  };

  const handleDirectScreening = () => {
    runScreening();
  };

  if (isLoadingQuestions) {
    return (
      <div className="card text-center animate-fade-in" style={{ maxWidth: '680px', margin: '2rem auto', padding: '3.5rem 2rem' }}>
        <Loader2 size={42} className="animate-spin" style={{ color: 'var(--color-primary)', margin: '0 auto 1.25rem' }} />
        <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--color-primary)', marginBottom: '0.5rem' }}>
          Analyzing Clinical Picture for Clarifying Questions...
        </h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', maxWidth: '440px', margin: '0 auto' }}>
          Clinexa is evaluating potential ambiguities, pain/weakness patterns, and anatomical specificity to tailor follow-up questions.
        </p>
      </div>
    );
  }

  // If no clarifying questions exist or error occurred
  if (!clarifyingQuestions || clarifyingQuestions.length === 0) {
    return (
      <div className="card animate-fade-in" style={{ maxWidth: '720px', margin: '0 auto', padding: '2.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
            <CheckCircle2 size={32} />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-primary)', marginBottom: '0.5rem' }}>
            Clinical Narrative Ready for Screening
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.925rem', maxWidth: '520px', margin: '0 auto' }}>
            {loadError || "Your narrative and structured responses provide sufficient initial clinical context. No further automated clarifying questions are needed at this stage."}
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1.5rem', borderTop: '1px solid var(--color-border)' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setCurrentStep(3)}
            disabled={isAnalyzing}
          >
            <ArrowLeft size={18} /> Back to Review
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleDirectScreening}
            disabled={isAnalyzing}
          >
            {isAnalyzing ? 'Running Screening...' : 'Proceed to Differential Screening'}
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    );
  }

  const progressPercent = Math.round(((currentIndex + 1) / clarifyingQuestions.length) * 100);

  return (
    <div className="card animate-fade-in" style={{ maxWidth: '780px', margin: '0 auto', padding: '2.25rem' }}>
      {/* Header and Progress */}
      <div style={{ marginBottom: '1.75rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ backgroundColor: '#e0f2fe', color: '#0369a1', padding: '0.4rem', borderRadius: 'var(--radius-sm)' }}>
              <HelpCircle size={18} />
            </div>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Adaptive Clinical Clarification
            </span>
          </div>

          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Question {currentIndex + 1} of {clarifyingQuestions.length}
          </span>
        </div>

        {/* Progress Bar */}
        <div style={{ width: '100%', height: '6px', backgroundColor: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }}>
          <div style={{
            width: `${progressPercent}%`,
            height: '100%',
            backgroundColor: 'var(--color-secondary)',
            transition: 'width 0.3s ease'
          }} />
        </div>
      </div>

      {/* Current Question Body */}
      {currentQuestion && (
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--color-primary)', marginBottom: '0.6rem', lineHeight: '1.4' }}>
            {currentQuestion.question_text}
          </h3>

          {/* Rationale explanation */}
          {currentQuestion.rationale && (
            <div style={{ backgroundColor: '#f8fafc', borderLeft: '3px solid var(--color-secondary)', padding: '0.6rem 0.9rem', marginBottom: '1.5rem', borderRadius: '0 var(--radius-sm) var(--radius-sm) 0' }}>
              <p style={{ margin: 0, fontSize: '0.825rem', color: '#475569', lineHeight: '1.4' }}>
                <Sparkles size={13} style={{ display: 'inline', marginRight: '4px', verticalAlign: '-1px', color: 'var(--color-secondary)' }} />
                <strong>Clinical rationale:</strong> {currentQuestion.rationale}
              </p>
            </div>
          )}

          {/* Options */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1.25rem' }}>
            {currentQuestion.options && currentQuestion.options.map((opt) => {
              const isSelected = selectedAnswer === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  className={`btn ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                  style={{
                    justifyContent: 'flex-start',
                    textAlign: 'left',
                    padding: '0.75rem 1rem',
                    fontSize: '0.925rem',
                    borderRadius: 'var(--radius-md)',
                    border: isSelected ? '1px solid var(--color-primary)' : '1px solid var(--color-border)',
                  }}
                  onClick={() => setSelectedAnswer(opt)}
                >
                  <div style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    border: isSelected ? '5px solid white' : '2px solid #94a3b8',
                    backgroundColor: isSelected ? 'var(--color-primary)' : 'transparent',
                    marginRight: '0.75rem',
                    flexShrink: 0
                  }} />
                  {opt}
                </button>
              );
            })}

            {/* Default neutral choices */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', marginTop: '0.25rem' }}>
              <button
                type="button"
                className={`btn btn-sm ${selectedAnswer === "I don't know" ? 'btn-primary' : 'btn-secondary'}`}
                style={{ fontSize: '0.825rem' }}
                onClick={() => setSelectedAnswer("I don't know")}
              >
                I don't know / Not sure
              </button>
              <button
                type="button"
                className={`btn btn-sm ${selectedAnswer === "Prefer not to answer" ? 'btn-primary' : 'btn-secondary'}`}
                style={{ fontSize: '0.825rem' }}
                onClick={() => setSelectedAnswer("Prefer not to answer")}
              >
                Prefer not to answer
              </button>
            </div>
          </div>

          {/* Optional detail field */}
          <div className="form-group">
            <label className="form-label" style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '0.35rem', display: 'block' }}>
              Any specific detail to add (optional):
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g., Noticeable in the left side mostly, or exacerbated by cold air"
              value={customDetail}
              onChange={(e) => setCustomDetail(e.target.value)}
              style={{ fontSize: '0.85rem' }}
            />
          </div>
        </div>
      )}

      {/* Navigation & Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1.25rem', borderTop: '1px solid var(--color-border)' }}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              if (currentIndex > 0) {
                setCurrentIndex(prev => prev - 1);
              } else {
                setCurrentStep(3); // Back to Extraction Review
              }
            }}
            disabled={isAnalyzing}
          >
            <ArrowLeft size={16} />
            {currentIndex > 0 ? 'Previous Question' : 'Back to Review'}
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleSkip}
            disabled={isAnalyzing}
            title="Skip this question without recording an answer"
          >
            <SkipForward size={16} /> Skip
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ fontSize: '0.85rem' }}
            onClick={handleDirectScreening}
            disabled={isAnalyzing}
          >
            Finish & Screen Now
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSaveAndNext}
            disabled={isAnalyzing}
          >
            {currentIndex < clarifyingQuestions.length - 1 ? (
              <>Save & Next <ArrowRight size={16} /></>
            ) : (
              <>Complete & Screen <Check size={16} /></>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
