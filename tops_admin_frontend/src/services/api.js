
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000, // 60 seconds for AI responses
});

// Request interceptor: Attach admin JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('admin_token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: Unified error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      if (
        error.response.status === 401 &&
        !window.location.pathname.includes('/login')
      ) {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_profile');
        window.location.href = '/login';
      }

      let detail =
        error.response.data?.detail ||
        error.response.data?.message;

      if (Array.isArray(detail)) {
        detail = detail
          .map((err) => `${err.loc?.[1] || 'field'}: ${err.msg}`)
          .join(', ');
      }

      error.friendlyMessage =
        detail || `Request failed with status ${error.response.status}`;
    } else if (error.request) {
      error.friendlyMessage =
        'Server unreachable. Please ensure the FastAPI backend is running on ' +
        API_BASE_URL;
    } else {
      error.friendlyMessage = error.message;
    }

    return Promise.reject(error);
  }
);

// --------------------------------------------------
// BACKEND HEALTH CHECK
// --------------------------------------------------

export const checkBackendHealth = async () => {
  try {
    const response = await api.get('/');

    return {
      online: response.status >= 200 && response.status < 300,
      message: 'FastAPI backend connected successfully',
    };
  } catch (error) {
    return {
      online: false,
      message: 'FastAPI backend is offline',
    };
  }
};
// --------------------------------------------------
// CHAT API WITH CONVERSATION HISTORY
// --------------------------------------------------

export const sendChatMessage = async (
  question,
  conversationHistory = []
) => {
  const payload = {
    question: question.trim(),
    conversation_history: conversationHistory,
  };

  try {
    const response = await api.post('/agent/chat', payload);

    return {
      answer: response.data?.answer || response.data?.response || '',
      source: response.data?.source || null,
      sourcePages: response.data?.sourcePages || [],
    };
  } catch (error) {
    // Fallback to the older chat endpoint if needed
    if (
      error.response &&
      [404, 405].includes(error.response.status)
    ) {
      const fallbackResponse = await api.post('/chat', payload);

      return {
        answer:
          fallbackResponse.data?.answer ||
          fallbackResponse.data?.response ||
          '',
        source: fallbackResponse.data?.source || null,
        sourcePages: fallbackResponse.data?.sourcePages || [],
      };
    }

    throw error;
  }
};

// --------------------------------------------------
// COURSES API
// --------------------------------------------------

export const fetchCourses = async () => {
  const response = await api.get('/courses');

  if (Array.isArray(response.data)) {
    return response.data;
  }

  return response.data?.data || [];
};

// --------------------------------------------------
// COURSE DETAILS API
// --------------------------------------------------

export const fetchCourseDetails = async (courseId) => {
  const response = await api.get(`/courses/${courseId}`);
  return response.data?.data || response.data;
};

// --------------------------------------------------
// REGISTRATION API
// --------------------------------------------------

export const registerStudentInterest = async (registrationData) => {
  const response = await api.post(
    '/registrations/chatbot',
    registrationData
  );

  return response.data;
};

// --------------------------------------------------
// STRIPE CHECKOUT API
// --------------------------------------------------

export const createStripeCheckoutSession = async (registrationId) => {
  const response = await api.post(
    '/payments/create-checkout-session',
    {
      registration_id: Number(registrationId),
    }
  );

  return response.data;
};

// --------------------------------------------------
// STRIPE SESSION VERIFICATION
// --------------------------------------------------

export const verifyStripeSession = async (sessionId) => {
  const response = await api.get('/payments/verify-session', {
    params: {
      session_id: sessionId,
    },
  });

  return response.data;
};

// --------------------------------------------------

export default api;
