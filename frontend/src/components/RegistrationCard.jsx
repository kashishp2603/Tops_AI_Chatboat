import React, { useState, useEffect } from 'react';
import { User, Mail, Phone, BookOpen, ArrowRight, AlertCircle, X } from 'lucide-react';
import { registerStudentInterest } from '../services/api';
import './RegistrationCard.css';

export default function RegistrationCard({
  courses,
  defaultCourseId = '',
  onRegistrationSuccess,
  onCancel,
}) {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    course_id: defaultCourseId || (courses.length > 0 ? String(courses[0].id) : '1'),
  });

  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (defaultCourseId) {
      setFormData((prev) => ({ ...prev, course_id: String(defaultCourseId) }));
    } else if (courses.length > 0) {
      setFormData((prev) =>
        courses.some((c) => String(c.id) === String(prev.course_id))
          ? prev
          : { ...prev, course_id: String(courses[0].id) }
      );
    }
  }, [courses, defaultCourseId]);

  const validate = () => {
    const errors = {};
    if (!formData.full_name.trim()) {
      errors.full_name = 'Full name is required';
    } else if (formData.full_name.trim().length < 2) {
      errors.full_name = 'Name must be at least 2 characters';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim()) {
      errors.email = 'Email address is required';
    } else if (!emailRegex.test(formData.email.trim())) {
      errors.email = 'Please enter a valid email address';
    }

    const phoneDigits = formData.phone.replace(/\D/g, '');
    if (!formData.phone.trim()) {
      errors.phone = 'Mobile number is required';
    } else if (phoneDigits.length < 10) {
      errors.phone = 'Enter a valid 10-digit mobile number';
    }

    if (!formData.course_id) {
      errors.course_id = 'Please select a course';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (serverError) setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate() || isSubmitting) return;

    setIsSubmitting(true);
    setServerError('');

    try {
      const response = await registerStudentInterest({
        full_name: formData.full_name,
        email: formData.email,
        phone: formData.phone,
        course_id: formData.course_id,
      });

      if (response.success && response.data) {
        onRegistrationSuccess(response.data);
      } else {
        setServerError(response.message || 'Registration could not be completed.');
      }
    } catch (err) {
      setServerError(err.message || 'Unable to submit registration right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="inchat-reg-card">
      <div className="inchat-reg-header">
        <div>
          <h4 className="inchat-reg-title">Course Registration</h4>
          <span className="inchat-reg-sub">Enter your details to register your course interest</span>
        </div>
        {onCancel && (
          <button
            type="button"
            className="inchat-reg-close"
            onClick={onCancel}
            aria-label="Close registration form"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {serverError && (
        <div className="inchat-reg-error" role="alert">
          <AlertCircle size={15} />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="inchat-reg-form">
        <div className="inchat-form-group">
          <label className="inchat-label" htmlFor="reg_full_name">
            Full Name <span className="req">*</span>
          </label>
          <div className={`inchat-input-box ${formErrors.full_name ? 'box-error' : ''}`}>
            <User size={15} className="box-icon" />
            <input
              type="text"
              id="reg_full_name"
              name="full_name"
              value={formData.full_name}
              onChange={handleChange}
              placeholder="e.g. Rahul Sharma"
              disabled={isSubmitting}
              className="box-field"
            />
          </div>
          {formErrors.full_name && <span className="inchat-error-msg">{formErrors.full_name}</span>}
        </div>

        <div className="inchat-form-grid">
          <div className="inchat-form-group">
            <label className="inchat-label" htmlFor="reg_email">
              Email Address <span className="req">*</span>
            </label>
            <div className={`inchat-input-box ${formErrors.email ? 'box-error' : ''}`}>
              <Mail size={15} className="box-icon" />
              <input
                type="email"
                id="reg_email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="rahul@example.com"
                disabled={isSubmitting}
                className="box-field"
              />
            </div>
            {formErrors.email && <span className="inchat-error-msg">{formErrors.email}</span>}
          </div>

          <div className="inchat-form-group">
            <label className="inchat-label" htmlFor="reg_phone">
              Mobile Number <span className="req">*</span>
            </label>
            <div className={`inchat-input-box ${formErrors.phone ? 'box-error' : ''}`}>
              <Phone size={15} className="box-icon" />
              <input
                type="tel"
                id="reg_phone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="9876543210"
                disabled={isSubmitting}
                className="box-field"
              />
            </div>
            {formErrors.phone && <span className="inchat-error-msg">{formErrors.phone}</span>}
          </div>
        </div>

        <div className="inchat-form-group">
          <label className="inchat-label" htmlFor="reg_course_id">
            Selected Program <span className="req">*</span>
          </label>
          <div className="inchat-input-box">
            <BookOpen size={15} className="box-icon" />
            <select
              id="reg_course_id"
              name="course_id"
              value={formData.course_id}
              onChange={handleChange}
              disabled={isSubmitting}
              className="box-select"
            >
              {courses.length > 0 ? (
                courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name} ({course.category || 'General'})
                  </option>
                ))
              ) : (
                <option value="1">Loading available courses...</option>
              )}
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="inchat-btn-submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <span className="submit-spinner-row">
              <span className="btn-spinner"></span>
              <span>Submitting Registration...</span>
            </span>
          ) : (
            <span className="submit-text-row">
              <span>Submit Registration</span>
              <ArrowRight size={15} />
            </span>
          )}
        </button>
      </form>
    </div>
  );
}
