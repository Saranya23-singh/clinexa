import React, { useState, useEffect, useRef } from 'react';
import { useScreening } from '../context/ScreeningContext';
import { useAuth } from '../context/AuthContext';
import { sendCompanionChat, getCompanionHistory } from '../api/clinexaApi';
import { Send, X, Bot, User, Sparkles, AlertCircle, HelpCircle, LogIn } from 'lucide-react';

function FormattedMessage({ text }) {
  if (!text) return null;
  const paragraphs = text.split(/\n\n+/);
  return (
    <div className="companion-formatted-text">
      {paragraphs.map((p, pIdx) => {
        const lines = p.split('\n');
        return (
          <p key={pIdx} className="companion-paragraph">
            {lines.map((line, lIdx) => {
              const parts = line.split(/(\*\*[^*]+\*\*)/g);
              const isBullet = line.trim().startsWith('•') || line.trim().startsWith('-');
              return (
                <span key={lIdx} className={isBullet ? 'companion-bullet-line' : 'companion-line'}>
                  {parts.map((part, partIdx) => {
                    if (part.startsWith('**') && part.endsWith('**')) {
                      return <strong key={partIdx}>{part.slice(2, -2)}</strong>;
                    }
                    return part;
                  })}
                  {lIdx < lines.length - 1 && <br />}
                </span>
              );
            })}
          </p>
        );
      })}
    </div>
  );
}

export default function AICompanionDrawer({ isOpen, onClose }) {
  const { screeningResult, activeSessionId } = useScreening();
  const { user, isAuthenticated, openAuthModal } = useAuth();

  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! I am the **Clinexa Clinical AI Companion**.\n\nI can help you prepare for a doctor consultation, rephrase your symptoms clearly, or explain medical phenotypes and differential considerations.',
      suggestedQuestions: [
        'Help me describe my symptoms to a doctor',
        'What should I tell my doctor?',
        'What questions should I ask my doctor?',
        'What does this screening outcome mean?'
      ]
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [isOpen, messages]);

  // Keyboard accessibility: Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Load chat history if authenticated
  useEffect(() => {
    if (isAuthenticated && isOpen) {
      getCompanionHistory()
        .then(history => {
          if (history && history.length > 0) {
            const formatted = history.map(h => ({
              id: h.id,
              role: h.role,
              text: h.message
            }));
            setMessages(prev => [prev[0], ...formatted]);
          }
        })
        .catch(err => console.warn('Could not load companion history', err));
    }
  }, [isAuthenticated, isOpen]);

  if (!isOpen) return null;

  const handleSend = async (messageText = inputValue) => {
    const text = messageText.trim();
    if (!text || isSending) return;

    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: text
    };

    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsSending(true);

    try {
      const sessionIdToUse = activeSessionId || screeningResult?.session_id || null;
      const res = await sendCompanionChat(text, sessionIdToUse);

      const botMsg = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        text: res.reply,
        suggestedQuestions: res.suggested_questions || []
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: `⚠️ **Companion Notice**: ${err.message || 'Unable to connect to clinical knowledge service. Please try again.'}`
        }
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      className="companion-drawer-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="companion-title-heading"
    >
      <div className="companion-drawer-panel" onClick={(e) => e.stopPropagation()}>
        {/* 1. Header (Fixed at top of drawer) */}
        <div className="companion-panel-header">
          <div className="companion-header-branding">
            <div className="companion-avatar-icon">
              <Bot size={20} />
            </div>
            <div className="companion-header-meta">
              <h3 id="companion-title-heading">Clinexa AI Health Companion</h3>
              <span className="companion-status-chip">Grounded in HPO &amp; Orphanet</span>
            </div>
          </div>
          <button
            type="button"
            className="companion-close-button"
            onClick={onClose}
            aria-label="Close AI Companion drawer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Safety Disclaimer Strip */}
        <div className="companion-safety-strip">
          <AlertCircle size={14} className="flex-shrink-0" />
          <span>Educational clinical reasoning assistant. Non-diagnostic.</span>
        </div>

        {/* 2. Scrollable Conversation Body */}
        <div className="companion-panel-body">
          {messages.map((msg) => (
            <div key={msg.id} className={`companion-chat-row ${msg.role}`}>
              <div className="companion-chat-avatar">
                {msg.role === 'assistant' ? <Bot size={15} /> : <User size={15} />}
              </div>
              <div className="companion-chat-bubble">
                <FormattedMessage text={msg.text} />

                {/* Multi-line wrapping suggested question chips */}
                {msg.suggestedQuestions && msg.suggestedQuestions.length > 0 && (
                  <div className="companion-chips-container">
                    <span className="companion-chips-header">Suggested questions:</span>
                    <div className="companion-chips-wrap">
                      {msg.suggestedQuestions.map((q, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className="companion-chip"
                          onClick={() => handleSend(q)}
                        >
                          <HelpCircle size={12} className="flex-shrink-0" />
                          <span>{q}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {isSending && (
            <div className="companion-chat-row assistant">
              <div className="companion-chat-avatar"><Bot size={15} /></div>
              <div className="companion-chat-bubble companion-loading-bubble">
                <Sparkles size={14} className="animate-spin text-secondary" />
                <span>Evaluating clinical knowledge base...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* 3. Bottom Composer or Sign-In Prompt (Fixed at bottom of drawer) */}
        <div className="companion-panel-footer">
          {!isAuthenticated ? (
            <div className="companion-auth-card">
              <p>Sign in to ask personalized questions based on your clinical records.</p>
              <button
                type="button"
                className="btn btn-secondary btn-sm companion-auth-btn"
                onClick={() => openAuthModal('login')}
              >
                <LogIn size={15} />
                <span>Sign In to Chat</span>
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => { e.preventDefault(); handleSend(); }}
              className="companion-input-form"
            >
              <input
                type="text"
                className="companion-input"
                placeholder="Ask about symptoms, terminology, or findings..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isSending}
              />
              <button
                type="submit"
                className="btn btn-primary companion-send-button"
                disabled={!inputValue.trim() || isSending}
                aria-label="Send message"
              >
                <Send size={16} />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

