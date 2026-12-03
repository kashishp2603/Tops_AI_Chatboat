// Centralized API Service for TOPS Technologies Student Portal & AI Assistant
// Preserves all existing endpoints, request payloads, and response handling.

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

/**
 * Verify a Stripe Checkout session with the backend.
 * Synchronizes database Payment and Registration records.
 */
export async function verifyStripeSession(sessionId) {
  try {
    const res = await fetch(`${API_BASE_URL}/payments/verify-session/${sessionId}`, {
      method: 'GET',
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      return null;
    }
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * Sends a message to the AI Course Assistant (/agent/chat),
 * falling back to the course knowledge engine (/chat) if needed.
 */
export async function sendChatMessage(question) {
  const trimmed = question.trim();
  if (!trimmed) {
    throw new Error('Please enter a question before sending.');
  }

  // 1. Primary AI Assistant endpoint (/agent/chat)
  try {
    const res = await fetch(`${API_BASE_URL}/agent/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: trimmed }),
      signal: AbortSignal.timeout(60000),
    });

    if (res.ok) {
      const json = await res.json();
      return {
        answer: json.answer || 'I could not generate a response right now. Please try again.',
        source: 'agent',
      };
    }
  } catch {
    // Fall through cleanly to knowledge fallback
  }

  // 2. Fallback knowledge endpoint (/chat)
  try {
    const res = await fetch(`${API_BASE_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: trimmed }),
      signal: AbortSignal.timeout(30000),
    });

    if (res.ok) {
      const json = await res.json();
      return {
        answer: json.answer || 'I could not find an answer for that question right now.',
        source: 'rag',
        sourcePages: json.source_pages,
      };
    }
  } catch {
    // Handled by friendly user error below
  }

  throw new Error(
    'Our course assistant is temporarily unavailable right now. Please try again in a moment, or reach our admissions helpline at +91 97374 83040.'
  );
}

/**
 * Fetch all available active courses from GET /courses.
 */
export async function fetchCourses() {
  const res = await fetch(`${API_BASE_URL}/courses`, {
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error('Unable to load courses at the moment.');
  }
  const json = await res.json();
  return json.data || [];
}

/**
 * Fetch course categories from GET /courses/categories.
 */
export async function fetchCourseCategories() {
  const res = await fetch(`${API_BASE_URL}/courses/categories`, {
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error('Unable to load course categories.');
  }
  const json = await res.json();
  return json.categories || [];
}

/**
 * Fetch course details and syllabus modules from GET /courses/{course_id}.
 */
export async function fetchCourseDetails(courseId) {
  const res = await fetch(`${API_BASE_URL}/courses/${courseId}`, {
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error('Unable to load course details right now.');
  }
  const json = await res.json();
  return json.data;
}

/**
 * Register student interest via POST /chatbot/register-interest.
 * Payload: { full_name, email, phone, course_id }
 */
export async function registerStudentInterest(payload) {
  try {
    const res = await fetch(`${API_BASE_URL}/chatbot/register-interest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: payload.full_name.trim(),
        email: payload.email.trim().toLowerCase(),
        phone: payload.phone.trim(),
        course_id: Number(payload.course_id),
      }),
      signal: AbortSignal.timeout(15000),
    });

    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      const errorMsg =
        typeof json.detail === 'string'
          ? json.detail
          : 'We could not complete your registration. Please review your details and try again.';
      throw new Error(errorMsg);
    }

    return {
      success: true,
      message: json.message || 'Course interest registered successfully.',
      data: json.data,
    };
  } catch (err) {
    if (err instanceof TypeError || err.name === 'TimeoutError' || err.name === 'AbortError') {
      throw new Error(
        'We are unable to submit your registration right now. Please try again in a moment.'
      );
    }
    throw err;
  }
}

/**
 * Create Stripe Checkout Session via POST /payments/create-checkout-session.
 * Payload: { registration_id }
 */
export async function createStripeCheckoutSession(registrationId) {
  try {
    const res = await fetch(`${API_BASE_URL}/payments/create-checkout-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        registration_id: Number(registrationId),
      }),
      signal: AbortSignal.timeout(20000),
    });

    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      const errorMsg =
        typeof json.detail === 'string'
          ? json.detail
          : 'Unable to initiate payment at the moment. Please try again.';
      throw new Error(errorMsg);
    }

    return {
      success: true,
      message: json.message,
      paymentId: json.payment_id,
      registrationId: json.registration_id,
      courseName: json.course_name,
      amountPaise: json.amount_paise,
      currency: json.currency,
      paymentStatus: json.payment_status,
      sessionId: json.session_id,
      checkoutUrl: json.checkout_url,
    };
  } catch (err) {
    if (err instanceof TypeError || err.name === 'TimeoutError' || err.name === 'AbortError') {
      throw new Error('Unable to start checkout right now. Please try again in a moment.');
    }
    throw err;
  }
}
