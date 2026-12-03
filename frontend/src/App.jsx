import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  BookOpen,
  Code2,
  Compass,
  GraduationCap,
  Layers,
  Phone,
  ArrowRight,
  Clock,
  IndianRupee,
  X,
  CheckCircle2,
} from 'lucide-react';
import Header from './components/Header';
import ChatContainer from './components/ChatContainer';
import Footer from './components/Footer';
import {
  fetchCourses,
  fetchCourseCategories,
  fetchCourseDetails,
} from './services/api';
import './App.css';

export default function App() {
  const [chatKey, setChatKey] = useState(0);
  const [registrationRequest, setRegistrationRequest] = useState({ nonce: 0, courseId: '' });
  const [externalQuestion, setExternalQuestion] = useState({ nonce: 0, text: '' });
  const [focusTriggerCount, setFocusTriggerCount] = useState(0);
  const [stripeReturnData, setStripeReturnData] = useState(null);

  // Courses & categories fetched once at top level and shared with ChatContainer
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesUnavailable, setCoursesUnavailable] = useState(false);

  // Course detail modal state with client-side cache
  const [selectedCourseDetail, setSelectedCourseDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const courseDetailCacheRef = useRef(new Map());

  const loadCatalog = useCallback(async () => {
    setCoursesLoading(true);
    setCoursesUnavailable(false);
    try {
      const [coursesData, categoriesData] = await Promise.all([
        fetchCourses(),
        fetchCourseCategories().catch(() => []),
      ]);
      setCourses(coursesData);
      if (categoriesData.length > 0) {
        setCategories(categoriesData);
      } else {
        const derived = Array.from(
          new Set(coursesData.map((c) => c.category).filter(Boolean))
        ).sort();
        setCategories(derived);
      }
    } catch {
      setCoursesUnavailable(true);
    } finally {
      setCoursesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  // Detect return redirect from Stripe Checkout
  useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const pathname = window.location.pathname;

      if (pathname.includes('/payment/success') || urlParams.has('session_id')) {
        const sessionId = urlParams.get('session_id') || 'Completed Session';
        setStripeReturnData({ type: 'success', sessionId });
        window.history.replaceState({}, document.title, window.location.pathname);
        document.getElementById('assistant')?.scrollIntoView({ behavior: 'smooth' });
      } else if (pathname.includes('/payment/cancel') || urlParams.get('payment') === 'cancel') {
        setStripeReturnData({ type: 'cancel' });
        window.history.replaceState({}, document.title, window.location.pathname);
        document.getElementById('assistant')?.scrollIntoView({ behavior: 'smooth' });
      }
    } catch {
      // Ignore malformed query state
    }
  }, []);

  const scrollToAssistant = useCallback((shouldFocus = true) => {
    const el = document.getElementById('assistant');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (shouldFocus) {
      setFocusTriggerCount((prev) => prev + 1);
    }
  }, []);

  const handleResetChat = useCallback(() => {
    setChatKey((prev) => prev + 1);
    setStripeReturnData(null);
  }, []);

  const handleTriggerRegistration = useCallback(
    (courseId = '') => {
      setRegistrationRequest((prev) => ({
        nonce: prev.nonce + 1,
        courseId: courseId ? String(courseId) : '',
      }));
      scrollToAssistant(false);
    },
    [scrollToAssistant]
  );

  const handleAskAboutCourse = useCallback(
    (courseName) => {
      setExternalQuestion((prev) => ({
        nonce: prev.nonce + 1,
        text: `Tell me about ${courseName}, including its duration, fees, and modules.`,
      }));
      scrollToAssistant(false);
    },
    [scrollToAssistant]
  );

  const handleOpenCourseDetails = useCallback(async (course) => {
    setIsDetailModalOpen(true);
    setDetailError('');

    const cached = courseDetailCacheRef.current.get(course.id);
    if (cached) {
      setSelectedCourseDetail(cached);
      setDetailLoading(false);
      return;
    }

    setSelectedCourseDetail({
      id: course.id,
      name: course.name,
      category: course.category,
      duration: null,
      fees: null,
      modules: [],
    });
    setDetailLoading(true);

    try {
      const details = await fetchCourseDetails(course.id);
      if (details) {
        courseDetailCacheRef.current.set(course.id, details);
        setSelectedCourseDetail(details);
      }
    } catch {
      setDetailError('Course syllabus details could not be loaded right now. Please ask our Course Counsellor for complete details.');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeCourseModal = useCallback(() => {
    setIsDetailModalOpen(false);
  }, []);

  useEffect(() => {
    if (!isDetailModalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeCourseModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDetailModalOpen, closeCourseModal]);

  const filteredCourses = useMemo(() => {
    if (activeCategory === 'All') return courses;
    return courses.filter(
      (c) => String(c.category || '').toLowerCase() === activeCategory.toLowerCase()
    );
  }, [courses, activeCategory]);

  const filterOptions = useMemo(() => ['All', ...categories], [categories]);

  return (
    <div className="tops-site-wrapper">
      <Header onTalkToCounsellor={() => scrollToAssistant(true)} />

      <main>
        {/* Hero Section */}
        <section id="home" className="hero-section">
          <div className="section-container hero-content">
            <p className="hero-eyebrow">TOPS Technologies • IT Training Institute</p>
            <h1 className="hero-title">Build Your Future in Technology</h1>
            <p className="hero-subtitle">
              Explore industry-focused courses, develop practical skills and take the next step towards your career with TOPS Technologies.
            </p>
            <p className="hero-intro">
              Get guidance on IT and Non-IT training programs, review course syllabi, compare durations and fees, and register directly through our Course Counsellor below.
            </p>
            <div className="hero-actions">
              <button
                type="button"
                className="btn-primary-solid"
                onClick={() => scrollToAssistant(true)}
              >
                <span>Ask Course Counsellor</span>
                <ArrowRight size={16} />
              </button>
              <a href="#courses" className="btn-secondary-outline">
                Explore Courses
              </a>
            </div>
          </div>
        </section>

        {/* Main Highlight: Integrated AI Course Counsellor */}
        <section id="assistant" className="assistant-section" aria-label="TOPS Course Counsellor">
          <div className="section-container">
            <ChatContainer
              key={chatKey}
              courses={courses}
              registrationRequest={registrationRequest}
              externalQuestion={externalQuestion}
              focusTriggerCount={focusTriggerCount}
              stripeReturnData={stripeReturnData}
              onResetChat={handleResetChat}
            />
          </div>
        </section>

        {/* Explore Our Courses (Real Backend Data Only) */}
        <section id="courses" className="courses-section">
          <div className="section-container">
            <div className="section-header-row">
              <div>
                <h2 className="section-heading">Explore Our Courses</h2>
                <p className="section-subheading">
                  Browse active training programs and view module details or ask the counsellor for guidance.
                </p>
              </div>

              {filterOptions.length > 1 && (
                <div className="course-filter-group" role="tablist" aria-label="Course categories">
                  {filterOptions.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={activeCategory === cat}
                      className={`filter-tab-btn ${activeCategory === cat ? 'filter-tab-active' : ''}`}
                      onClick={() => setActiveCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {coursesLoading ? (
              <div className="courses-state-box">
                <p>Loading available courses...</p>
              </div>
            ) : coursesUnavailable ? (
              <div className="courses-state-box">
                <p>
                  Course listings are temporarily unavailable. You can ask our Course Counsellor above or call{' '}
                  <a href="tel:+919737483040" className="inline-text-link">+91 97374 83040</a>{' '}
                  for program information.
                </p>
                <button type="button" className="btn-retry-courses" onClick={loadCatalog}>
                  Try Again
                </button>
              </div>
            ) : filteredCourses.length === 0 ? (
              <div className="courses-state-box">
                <p>No courses found in this category right now.</p>
              </div>
            ) : (
              <div className="courses-grid">
                {filteredCourses.map((course) => (
                  <article key={course.id} className="course-card">
                    <div className="course-card-top">
                      <span className="course-category-tag">
                        {course.category || 'Program'}
                      </span>
                      <h3 className="course-card-title">{course.name}</h3>
                    </div>

                    <div className="course-card-actions">
                      <button
                        type="button"
                        className="btn-course-detail"
                        onClick={() => handleOpenCourseDetails(course)}
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        className="btn-course-ask"
                        onClick={() => handleAskAboutCourse(course.name)}
                      >
                        Ask Counsellor
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Why Learn with TOPS Technologies? */}
        <section id="about" className="why-section">
          <div className="section-container">
            <div className="section-header-center">
              <h2 className="section-heading">Why Learn with TOPS Technologies?</h2>
              <p className="section-subheading">
                Structured technical training focused on practical skills, clarity, and steady career growth.
              </p>
            </div>

            <div className="benefits-grid">
              <div className="benefit-card">
                <div className="benefit-icon">
                  <Code2 size={20} />
                </div>
                <h3 className="benefit-title">Practical Skill Training</h3>
                <p className="benefit-desc">
                  Learn through hands-on exercises and real project workflows instead of relying only on theory.
                </p>
              </div>

              <div className="benefit-card">
                <div className="benefit-icon">
                  <Layers size={20} />
                </div>
                <h3 className="benefit-title">Structured Curriculum</h3>
                <p className="benefit-desc">
                  Follow clear module-by-module learning paths built around current tools and industry expectations.
                </p>
              </div>

              <div className="benefit-card">
                <div className="benefit-icon">
                  <Compass size={20} />
                </div>
                <h3 className="benefit-title">IT &amp; Non-IT Pathways</h3>
                <p className="benefit-desc">
                  Programs designed for computer science graduates, working professionals, and learners transitioning from Non-IT fields.
                </p>
              </div>

              <div className="benefit-card">
                <div className="benefit-icon">
                  <GraduationCap size={20} />
                </div>
                <h3 className="benefit-title">Guided Admission Support</h3>
                <p className="benefit-desc">
                  Get clear answers on course suitability, duration, fees, and enrollment steps before you commit.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Our Learning Approach */}
        <section className="approach-section">
          <div className="section-container">
            <div className="section-header-center">
              <h2 className="section-heading">Our Learning Approach</h2>
              <p className="section-subheading">
                A clear, step-by-step path from choosing the right program to building job-ready confidence.
              </p>
            </div>

            <div className="approach-grid">
              <div className="approach-step">
                <span className="step-number">01</span>
                <h3 className="step-title">Course Selection &amp; Counselling</h3>
                <p className="step-desc">
                  Assess your current background and career goals to choose a course that matches your pace and interests.
                </p>
              </div>

              <div className="approach-step">
                <span className="step-number">02</span>
                <h3 className="step-title">Hands-On Module Practice</h3>
                <p className="step-desc">
                  Work systematically through core concepts, frameworks, and practical assignments with structured guidance.
                </p>
              </div>

              <div className="approach-step">
                <span className="step-number">03</span>
                <h3 className="step-title">Portfolio &amp; Career Readiness</h3>
                <p className="step-desc">
                  Apply what you have learned in practical work so you feel prepared for technical interviews and roles.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Contact / Counselling CTA */}
        <section id="contact" className="contact-cta-section">
          <div className="section-container">
            <div className="contact-cta-box">
              <div className="contact-cta-text">
                <h2 className="contact-cta-heading">Ready to Take the Next Step?</h2>
                <p className="contact-cta-sub">
                  Register your course interest online or speak with our admissions desk for personalized guidance.
                </p>
              </div>
              <div className="contact-cta-actions">
                <button
                  type="button"
                  className="btn-primary-solid"
                  onClick={() => handleTriggerRegistration('')}
                >
                  <span>Register Your Interest</span>
                  <ArrowRight size={16} />
                </button>
                <a href="tel:+919737483040" className="btn-secondary-outline">
                  <Phone size={15} />
                  <span>+91 97374 83040</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      {/* Course Details Modal */}
      {isDetailModalOpen && selectedCourseDetail && (
        <div
          className="course-modal-backdrop"
          onClick={closeCourseModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="course-modal-title"
        >
          <div
            className="course-modal-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="course-modal-header">
              <div>
                <span className="course-category-tag">
                  {selectedCourseDetail.category || 'Program'}
                </span>
                <h3 id="course-modal-title" className="course-modal-title">
                  {selectedCourseDetail.name}
                </h3>
              </div>
              <button
                type="button"
                className="course-modal-close"
                onClick={closeCourseModal}
                aria-label="Close course details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="course-modal-body">
              {detailLoading ? (
                <p className="modal-loading-text">Loading course duration, fees, and syllabus...</p>
              ) : detailError ? (
                <p className="modal-error-text">{detailError}</p>
              ) : (
                <>
                  <div className="course-meta-grid">
                    <div className="course-meta-item">
                      <Clock size={16} className="meta-icon" />
                      <div>
                        <span className="meta-label">Duration</span>
                        <span className="meta-value">
                          {selectedCourseDetail.duration || 'Contact counsellor'}
                        </span>
                      </div>
                    </div>
                    <div className="course-meta-item">
                      <IndianRupee size={16} className="meta-icon" />
                      <div>
                        <span className="meta-label">Course Fee</span>
                        <span className="meta-value">
                          {selectedCourseDetail.fees != null
                            ? `₹${Number(selectedCourseDetail.fees).toLocaleString('en-IN')}`
                            : 'Contact counsellor'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="course-modules-block">
                    <h4 className="modules-heading">
                      <BookOpen size={15} />
                      <span>Syllabus Modules</span>
                    </h4>
                    {selectedCourseDetail.modules && selectedCourseDetail.modules.length > 0 ? (
                      <ul className="modules-list">
                        {selectedCourseDetail.modules.map((mod) => (
                          <li key={mod.id || mod.module_name} className="module-list-item">
                            <CheckCircle2 size={14} className="module-check-icon" />
                            <span>{mod.module_name}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="modules-empty-text">
                        Module breakdown is available via our Course Counsellor.
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="course-modal-footer">
              <button
                type="button"
                className="btn-secondary-outline"
                onClick={() => {
                  const name = selectedCourseDetail.name;
                  closeCourseModal();
                  handleAskAboutCourse(name);
                }}
              >
                Ask in Chat
              </button>
              <button
                type="button"
                className="btn-primary-solid"
                onClick={() => {
                  const cid = selectedCourseDetail.id;
                  closeCourseModal();
                  handleTriggerRegistration(cid);
                }}
              >
                Register for This Course
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
