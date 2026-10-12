import React, { useState, useEffect, useRef } from 'react';
import { useScreening } from '../context/ScreeningContext';
import { useAuth } from '../context/AuthContext';
import { sendCompanionChat, getCompanionHistory } from '../api/clinexaApi';
import { MessageSquare, Send, X, Bot, User, Sparkles, BookOpen, AlertCircle, HelpCircle } from 'lucide-react';

export default function AICompanionDrawer({ isOpen, onClose }) {
  const { screeningResult } = useScreening();
  const { user, isAuthenticated, openAuthModal } = useAuth();

  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! I am the **Clinexa Clinical AI Companion**.\n\nI can help you understand your screening outcomes, explain medical phenotypes and Information Content (IC), or suggest questions for your next doctor appointment.',
      suggestedQuestions: [
        'What does my screening outcome mean?',
        'What is Information Content (IC)?',
        'What questions should I ask my doctor?'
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
      const activeSessionId = screeningResult?.session_id || null;
      const res = await sendCompanionChat(text, activeSessionId);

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
    <div className="companion-drawer-backdrop" onClick={onClose}>
      <div className="companion-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="companion-header">
          <div className="companion-title">
            <div className="companion-icon-box">
              <Bot size={22} className="text-secondary" />
            </div>
            <div>
              <h3>Clinexa AI Health Companion</h3>
              <span className="companion-badge">Grounding: HPO & Orphanet KB</span>
            </div>
          </div>
          <button className="companion-close-btn" onClick={onClose} aria-label="Close Companion">
            <X size={20} />
          </button>
        </div>

        <div className="companion-disclaimer">
          <AlertCircle size={14} />
          <span>Educational assistant grounded strictly in Orphanet & HPO. Non-diagnostic.</span>
        </div>

        <div className="companion-messages">
          {messages.map((msg) => (
            <div key={msg.id} className={`companion-msg-wrap ${msg.role}`}>
              <div className="msg-avatar">
                {msg.role === 'assistant' ? <Bot size={16} /> : <User size={16} />}
              </div>
              <div className="msg-bubble">
                <div className="msg-content" style={{ whiteSpace: 'pre-wrap' }}>
                  {msg.text}
                </div>

                {msg.suggestedQuestions && msg.suggestedQuestions.length > 0 && (
                  <div className="suggested-chips">
                    <span className="chips-label">Suggested follow-ups:</span>
                    <div className="chips-list">
                      {msg.suggestedQuestions.map((q, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className="chip-btn"
                          onClick={() => handleSend(q)}
                        >
                          <HelpCircle size={12} />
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
            <div className="companion-msg-wrap assistant">
              <div className="msg-avatar"><Bot size={16} /></div>
              <div className="msg-bubble loading-dots">
                <span>Grounding response with clinical knowledge base...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="companion-input-box">
          {!isAuthenticated ? (
            <div className="companion-auth-gate">
              <p>Sign in to unlock personalized questions based on your saved screening records.</p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => openAuthModal('login')}
              >
                Sign In to Chat
              </button>
            </div>
          ) : (
            <div className="input-group-row">
              <input
                type="text"
                placeholder="Ask about symptoms, terminology, or doctor questions..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isSending}
              />
              <button
                type="button"
                className="btn btn-primary btn-icon"
                onClick={() => handleSend()}
                disabled={!inputValue.trim() || isSending}
                aria-label="Send message"
              >
                <Send size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
