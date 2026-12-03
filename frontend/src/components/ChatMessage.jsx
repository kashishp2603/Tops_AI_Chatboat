import React from 'react';
import { Bot, User, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import RegistrationCard from './RegistrationCard';
import PaymentCard from './PaymentCard';
import './ChatMessage.css';

function formatInline(text) {
  const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="msg-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={index} className="msg-code">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function renderFormattedContent(content) {
  if (!content) return null;
  const lines = content.split('\n');

  return lines.map((line, idx) => {
    if (line.startsWith('### ')) {
      return (
        <h4 key={idx} className="msg-h4">
          {formatInline(line.replace('### ', ''))}
        </h4>
      );
    }
    if (line.startsWith('## ')) {
      return (
        <h3 key={idx} className="msg-h3">
          {formatInline(line.replace('## ', ''))}
        </h3>
      );
    }
    if (line.startsWith('- ') || line.startsWith('• ') || line.startsWith('* ')) {
      return (
        <li key={idx} className="msg-li">
          {formatInline(line.slice(2))}
        </li>
      );
    }
    if (/^\d+\.\s/.test(line)) {
      return (
        <div key={idx} className="msg-numbered-line">
          {formatInline(line)}
        </div>
      );
    }
    if (!line.trim()) {
      return <div key={idx} className="msg-spacing" />;
    }
    return (
      <p key={idx} className="msg-p">
        {formatInline(line)}
      </p>
    );
  });
}

const ChatMessage = React.memo(function ChatMessage({
  message,
  courses,
  defaultCourseId,
  onRegistrationSuccess,
  onCancelRegistration,
  onTriggerRegistration,
}) {
  const isUser = message.sender === 'user';

  return (
    <div className={`chat-msg-row ${isUser ? 'msg-row-user' : 'msg-row-bot'}`}>
      {!isUser && (
        <div className="avatar-bubble bot-avatar" aria-hidden="true">
          <Bot size={16} />
        </div>
      )}

      <div className="msg-bubble-wrap">
        <div className={`msg-bubble ${isUser ? 'bubble-user' : 'bubble-bot'}`}>
          {message.text && (
            <div className="msg-text-content">
              {renderFormattedContent(message.text)}
            </div>
          )}

          {message.type === 'registration_form' && (
            <RegistrationCard
              courses={courses}
              defaultCourseId={message.defaultCourseId || defaultCourseId}
              onRegistrationSuccess={onRegistrationSuccess}
              onCancel={onCancelRegistration}
            />
          )}

          {message.type === 'payment_card' && message.registrationData && (
            <PaymentCard registration={message.registrationData} />
          )}

          {message.type === 'stripe_return_success' && (
            <div className="stripe-return-banner return-success">
              <CheckCircle2 size={20} className="return-icon" />
              <div>
                <h5>Payment Completed</h5>
                <p>
                  Thank you! Your payment reference <code>{message.sessionId}</code> has been
                  received. Our admissions team will confirm your enrollment and share your batch schedule shortly.
                </p>
              </div>
            </div>
          )}

          {message.type === 'stripe_return_cancel' && (
            <div className="stripe-return-banner return-cancel">
              <AlertTriangle size={20} className="return-icon" />
              <div>
                <h5>Checkout Cancelled</h5>
                <p>
                  Your payment was not completed, but your course registration remains saved. You
                  can complete your fee payment anytime.
                </p>
              </div>
            </div>
          )}

          {message.showRegisterCta && (
            <div className="msg-inline-cta">
              <button
                type="button"
                className="btn-msg-register"
                onClick={() => onTriggerRegistration()}
              >
                <span>Open Registration Form</span>
                <ArrowRight size={14} />
              </button>
            </div>
          )}
        </div>

        {message.timestamp && (
          <span className={`msg-time ${isUser ? 'time-user' : 'time-bot'}`}>
            {new Date(message.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        )}
      </div>

      {isUser && (
        <div className="avatar-bubble user-avatar" aria-hidden="true">
          <User size={16} />
        </div>
      )}
    </div>
  );
});

export default ChatMessage;
