import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Bot, UserPlus, RefreshCw, ArrowDown } from 'lucide-react';
import ChatMessage from './ChatMessage';
import { sendChatMessage, verifyStripeSession } from '../services/api';
import './ChatContainer.css';

const DEFAULT_WELCOME_MESSAGE = {
  id: 'welcome-1',
  sender: 'bot',
  type: 'text',
  text: `Hello! Welcome to TOPS Technologies. I'm your Course Counsellor assistant. I can help you explore our IT and Non-IT courses, check fees and duration, choose a program based on your background, or register for admission. How can I help you today?`,
  timestamp: new Date(),
};

const SUGGESTED_QUESTIONS = [
  'Which courses are available?',
  'Tell me about Data Science.',
  'I am from a Non-IT background. Which course should I choose?',
  'How can I register for a course?',
  'What are the course fees?',
];

export default function ChatContainer({
  courses = [],
  registrationRequest,
  externalQuestion,
  focusTriggerCount = 0,
  stripeReturnData,
  onResetChat,
}) {
  const [messages, setMessages] = useState([DEFAULT_WELCOME_MESSAGE]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showScrollButton, setShowScrollButton] = useState(false);

  const streamRef = useRef(null);
  const inputRef = useRef(null);
  const inFlightRef = useRef(false);
  const isNearBottomRef = useRef(true);
  const hasMountedRef = useRef(false);
  const verifiedSessionRef = useRef(null);

  const scrollStreamToBottom = useCallback((behavior = 'smooth') => {
    const el = streamRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior,
    });
  }, []);

  const handleStreamScroll = useCallback(() => {
    const el = streamRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 80;
    isNearBottomRef.current = nearBottom;
    setShowScrollButton(!nearBottom);
  }, []);

  // Only scroll the internal chat container after user/bot activity, never the outer page on mount
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    if (isNearBottomRef.current) {
      scrollStreamToBottom('smooth');
    }
  }, [messages, isLoading, scrollStreamToBottom]);

  // Focus input when requested by header/hero CTA
  useEffect(() => {
    if (focusTriggerCount > 0) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [focusTriggerCount]);

  // Handle Stripe return redirect (success or cancel) cleanly
  useEffect(() => {
    if (!stripeReturnData) return;

    if (stripeReturnData.type === 'success') {
      const sid = stripeReturnData.sessionId;
      if (sid && sid !== 'Completed Session' && verifiedSessionRef.current !== sid) {
        verifiedSessionRef.current = sid;
        verifyStripeSession(sid).then((verResult) => {
          if (verResult && verResult.payment_status === 'paid') {
            setMessages((prev) => [
              ...prev,
              {
                id: `stripe-verified-${Date.now()}`,
                sender: 'bot',
                type: 'text',
                text: `**Payment Verified & Recorded**\n\n- **Course:** ${verResult.course_name || 'Selected Course'}\n- **Amount:** ₹${verResult.amount_inr}\n- **Registration Reference:** \`#${verResult.registration_id}\`\n- **Status:** **Paid**\n\nYour seat is confirmed. Welcome to TOPS Technologies!`,
                timestamp: new Date(),
              },
            ]);
            return;
          }

          setMessages((prev) => [
            ...prev,
            {
              id: `stripe-success-${Date.now()}`,
              sender: 'bot',
              type: 'stripe_return_success',
              sessionId: sid,
              timestamp: new Date(),
            },
          ]);
        });
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `stripe-success-${Date.now()}`,
            sender: 'bot',
            type: 'stripe_return_success',
            sessionId: sid,
            timestamp: new Date(),
          },
        ]);
      }
    } else if (stripeReturnData.type === 'cancel') {
      setMessages((prev) => [
        ...prev,
        {
          id: `stripe-cancel-${Date.now()}`,
          sender: 'bot',
          type: 'stripe_return_cancel',
          timestamp: new Date(),
        },
      ]);
    }
  }, [stripeReturnData]);

  const handleOpenRegistrationCard = useCallback(
    (courseId = '') => {
      isNearBottomRef.current = true;
      setMessages((prev) => {
        const lastMsg = prev[prev.length - 1];
        if (lastMsg && lastMsg.type === 'registration_form') {
          if (!courseId || String(lastMsg.defaultCourseId || '') === String(courseId)) {
            return prev;
          }
        }
        return [
          ...prev,
          {
            id: `bot-reg-prompt-${Date.now()}`,
            sender: 'bot',
            type: 'text',
            text: `Certainly. Please fill in your details below to register your interest and proceed with admission.`,
            timestamp: new Date(),
          },
          {
            id: `reg-form-${Date.now()}`,
            sender: 'bot',
            type: 'registration_form',
            defaultCourseId: courseId ? String(courseId) : '',
            timestamp: new Date(),
          },
        ];
      });
    },
    []
  );

  // Triggered when user clicks Register from outside the chat
  useEffect(() => {
    if (registrationRequest && registrationRequest.nonce > 0) {
      handleOpenRegistrationCard(registrationRequest.courseId || '');
    }
  }, [registrationRequest, handleOpenRegistrationCard]);

  const handleSendMessage = useCallback(
    async (textToSend) => {
      const text = (typeof textToSend === 'string' ? textToSend : inputValue).trim();
      if (!text || inFlightRef.current) return;

      const isRegIntent =
        /^(i want to |i'd like to |please )?(register|enroll|sign up|book seat|join)( for| in)?( a| this)?( course)?$/i.test(text) ||
        (/register|enroll|sign up|book seat|join course/i.test(text) &&
          !/how|what|why|when|where|fees|duration|modules|syllabus|process|steps|status|check|paid|payment/i.test(text));

      isNearBottomRef.current = true;
      const userMsg = {
        id: `user-${Date.now()}`,
        sender: 'user',
        type: 'text',
        text,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMsg]);
      if (typeof textToSend !== 'string') {
        setInputValue('');
      }

      if (isRegIntent) {
        setIsLoading(true);
        setTimeout(() => {
          setIsLoading(false);
          handleOpenRegistrationCard();
        }, 250);
        return;
      }

      inFlightRef.current = true;
      setIsLoading(true);

      try {
        const result = await sendChatMessage(text);
        const botResponseText = result.answer || '';
        const suggestsRegistration =
          /register|fill out the registration|registration form|register_student/i.test(
            botResponseText
          );

        setMessages((prev) => [
          ...prev,
          {
            id: `bot-${Date.now()}`,
            sender: 'bot',
            type: 'text',
            text: botResponseText,
            showRegisterCta: suggestsRegistration,
            timestamp: new Date(),
          },
        ]);
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          {
            id: `bot-err-${Date.now()}`,
            sender: 'bot',
            type: 'text',
            text:
              err.message ||
              'Our course assistant is temporarily unavailable right now. Please try again in a moment.',
            timestamp: new Date(),
          },
        ]);
      } finally {
        inFlightRef.current = false;
        setIsLoading(false);
      }
    },
    [inputValue, handleOpenRegistrationCard]
  );

  // Triggered when user clicks "Ask in Chat" on a course card
  useEffect(() => {
    if (externalQuestion && externalQuestion.nonce > 0 && externalQuestion.text) {
      handleSendMessage(externalQuestion.text);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalQuestion]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleRegistrationSuccess = useCallback((regData) => {
    isNearBottomRef.current = true;
    setMessages((prev) => [
      ...prev,
      {
        id: `bot-reg-success-${Date.now()}`,
        sender: 'bot',
        type: 'text',
        text: `**Course Registration Saved**\n\n- **Student:** ${regData.student_name}\n- **Course:** ${regData.course_name}\n- **Reference ID:** \`#${regData.registration_id}\`\n\nYour registration has been recorded with status **${regData.status}**. You can proceed to online payment below to confirm your admission.`,
        timestamp: new Date(),
      },
      {
        id: `pay-card-${Date.now()}`,
        sender: 'bot',
        type: 'payment_card',
        registrationData: regData,
        timestamp: new Date(),
      },
    ]);
  }, []);

  const handleCancelRegistration = useCallback(() => {
    isNearBottomRef.current = true;
    setMessages((prev) => [
      ...prev,
      {
        id: `bot-reg-cancel-${Date.now()}`,
        sender: 'bot',
        type: 'text',
        text: `Registration closed. Feel free to ask any questions about our courses, syllabus, or fees whenever you're ready.`,
        timestamp: new Date(),
      },
    ]);
  }, []);

  return (
    <div className="chat-card">
      {/* Clean Institutional Chat Header */}
      <div className="chat-card-header">
        <div className="chat-header-identity">
          <div className="chat-header-icon" aria-hidden="true">
            <Bot size={18} />
          </div>
          <div>
            <h2 className="chat-header-title">TOPS Course Counsellor</h2>
            <p className="chat-header-subtitle">
              Ask about IT &amp; Non-IT courses, syllabus, duration, fees, or admission
            </p>
          </div>
        </div>

        <div className="chat-header-actions">
          <button
            type="button"
            className="btn-chat-action-primary"
            onClick={() => handleOpenRegistrationCard()}
          >
            <UserPlus size={14} />
            <span>Register</span>
          </button>
          <button
            type="button"
            className="btn-chat-action-secondary"
            onClick={onResetChat}
            title="Start a new conversation"
          >
            <RefreshCw size={14} />
            <span>New Chat</span>
          </button>
        </div>
      </div>

      {/* Scrollable Conversation Area */}
      <div
        className="chat-stream-area"
        ref={streamRef}
        onScroll={handleStreamScroll}
      >
        {messages.map((msg) => (
          <ChatMessage
            key={msg.id}
            message={msg}
            courses={courses}
            onRegistrationSuccess={handleRegistrationSuccess}
            onCancelRegistration={handleCancelRegistration}
            onTriggerRegistration={handleOpenRegistrationCard}
          />
        ))}

        {isLoading && (
          <div className="chat-msg-row msg-row-bot">
            <div className="avatar-bubble bot-avatar" aria-hidden="true">
              <Bot size={16} />
            </div>
            <div className="msg-bubble bubble-bot typing-indicator-bubble">
              <div className="typing-dots-animation" aria-hidden="true">
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
              </div>
              <span className="typing-text-label">Preparing response...</span>
            </div>
          </div>
        )}
      </div>

      {showScrollButton && (
        <button
          type="button"
          className="btn-jump-bottom"
          onClick={() => {
            isNearBottomRef.current = true;
            scrollStreamToBottom('smooth');
            setShowScrollButton(false);
          }}
        >
          <ArrowDown size={14} />
          <span>Latest messages</span>
        </button>
      )}

      {/* Suggested Questions */}
      <div className="chat-starters-bar" aria-label="Suggested questions">
        {SUGGESTED_QUESTIONS.map((question, index) => (
          <button
            key={index}
            type="button"
            className="starter-chip-btn"
            onClick={() => handleSendMessage(question)}
            disabled={isLoading}
          >
            {question}
          </button>
        ))}
      </div>

      {/* Clean Input Composer */}
      <div className="chat-input-toolbar">
        <div className="chat-input-capsule">
          <input
            ref={inputRef}
            type="text"
            className="chat-main-input"
            placeholder="Ask about courses, fees, duration, or registration..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            aria-label="Type your message"
          />

          <button
            type="button"
            className={`chat-btn-send ${inputValue.trim() && !isLoading ? 'btn-send-active' : ''}`}
            onClick={() => handleSendMessage()}
            disabled={!inputValue.trim() || isLoading}
            aria-label="Send message"
          >
            <Send size={17} />
          </button>
        </div>

        <div className="chat-input-subtext">
          Get instant guidance on TOPS Technologies courses, syllabus modules, and admission steps.
        </div>
      </div>
    </div>
  );
}
