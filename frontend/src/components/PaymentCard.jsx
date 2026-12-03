import React, { useState } from 'react';
import { CreditCard, ExternalLink, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { createStripeCheckoutSession } from '../services/api';
import './PaymentCard.css';

export default function PaymentCard({ registration }) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleProceedToPayment = async () => {
    if (!registration || !registration.registration_id) {
      setErrorMessage('Registration details are missing. Please register again.');
      return;
    }

    if (isProcessing) return;
    setIsProcessing(true);
    setErrorMessage('');

    try {
      const response = await createStripeCheckoutSession(registration.registration_id);

      if (response.success && response.checkoutUrl) {
        window.location.href = response.checkoutUrl;
      } else {
        setErrorMessage(response.message || 'Unable to open payment checkout right now.');
        setIsProcessing(false);
      }
    } catch (err) {
      setErrorMessage(err.message || 'Unable to start checkout. Please try again.');
      setIsProcessing(false);
    }
  };

  return (
    <div className="inchat-pay-card">
      <div className="inchat-pay-badge-row">
        <span className="pay-badge-confirmed">
          <CheckCircle2 size={13} />
          <span>Registration Saved</span>
        </span>
        <span className="pay-reg-id">Ref: #{registration.registration_id}</span>
      </div>

      <div className="inchat-pay-body">
        <h4 className="pay-course-name">
          {registration.course_name || 'Selected Course'}
        </h4>

        <div className="pay-details-list">
          <div className="pay-detail-row">
            <span className="pay-d-label">Student</span>
            <span className="pay-d-val">{registration.student_name || 'Student'}</span>
          </div>
          <div className="pay-detail-row">
            <span className="pay-d-label">Status</span>
            <span className={`pay-d-val ${registration.status === 'paid' ? 'status-paid' : 'status-pending'}`}>
              {registration.status === 'paid' ? 'Paid' : 'Pending Payment'}
            </span>
          </div>
        </div>

        {errorMessage && (
          <div className="pay-error-banner" role="alert">
            <AlertCircle size={15} />
            <span>{errorMessage}</span>
          </div>
        )}

        <p className="pay-instruction">
          Proceed to online checkout to complete your course fee payment and confirm your seat.
        </p>

        <button
          type="button"
          className="btn-pay-stripe"
          onClick={handleProceedToPayment}
          disabled={isProcessing}
        >
          {isProcessing ? (
            <span className="btn-pay-content">
              <span className="btn-pay-spinner"></span>
              <span>Opening Checkout...</span>
            </span>
          ) : (
            <span className="btn-pay-content">
              <CreditCard size={16} />
              <span>Proceed to Payment</span>
              <ExternalLink size={14} className="pay-external-icon" />
            </span>
          )}
        </button>

        <div className="pay-security-note">
          <ShieldCheck size={13} />
          <span>Encrypted payment processing powered by Stripe</span>
        </div>
      </div>
    </div>
  );
}
