# TOPS Technologies AI Admission Chatbot — Frontend

A modern, professional dark-themed React + Vite single-page chatbot interface for **TOPS Technologies**, built to connect directly to the existing FastAPI backend (`agent/chat`, `chat`, `courses`, `chatbot/register-interest`, and `payments/create-checkout-session`).

---

## 🌟 Highlights

- **Pure Chatbot Focus**: No marketing clutter, no catalog pages, no pricing tables, no testimonials. Only one focused chatbot page with a professional header and footer.
- **Design System**: Dark navy / black aesthetic (`#070a13`, `#0d1321`), with vibrant purple (`#8b5cf6`) and electric blue (`#3b82f6`) gradients, glowing cards, and smooth animations.
- **Dynamic Backend Course Data**: Courses are loaded dynamically from `GET /courses` when registering.
- **In-Chat Registration Form**: Allows students to register their interest inside the chat conversation and submits directly to `POST /chatbot/register-interest`.
- **In-Chat Stripe Checkout Card**: After registration, displays the verified `registration_id` and provides a one-click button calling `POST /payments/create-checkout-session`, then redirects to the real Stripe Checkout page.
- **Stripe Return Handling**: Detects return redirect queries (`/payment/success?session_id=...` or `/payment/cancel`) and displays clean status banners inside the chat.

---

## 📁 Frontend Project Structure

```
frontend/
├── public/
│   └── favicon.svg               # TOPS emblem icon
├── src/
│   ├── components/
│   │   ├── Header.jsx            # TOPS branding emblem, status badge, New Chat & Register buttons
│   │   ├── Header.css
│   │   ├── ChatContainer.jsx     # Chat conversation viewport, auto-scroll, chips & input bar
│   │   ├── ChatContainer.css
│   │   ├── ChatMessage.jsx       # Message bubble renderer, Markdown parsing & interactive cards
│   │   ├── ChatMessage.css
│   │   ├── RegistrationCard.jsx  # In-chat dynamic registration form
│   │   ├── RegistrationCard.css
│   │   ├── PaymentCard.jsx       # In-chat Stripe checkout card
│   │   ├── PaymentCard.css
│   │   ├── Footer.jsx            # Simple copyright & helpline footer
│   │   └── Footer.css
│   ├── services/
│   │   └── api.js                # Centralized API service for all FastAPI endpoints
│   ├── App.jsx                   # Single-page application shell
│   ├── App.css
│   ├── index.css                 # Global dark theme tokens & typography
│   └── main.jsx
├── .env                          # VITE_API_BASE_URL=http://127.0.0.1:8000
├── index.html
├── package.json
└── vite.config.js                # Vite config with API reverse proxy
```

---

## 🚀 Running the Project

### 1. Start the Frontend

Inside the `frontend` folder:
```bash
npm run dev
```
Open **`http://localhost:3000`** in your browser.

### 2. Start the Backend

In a separate terminal inside `Tops_ai_backend`:
```powershell
cd tops_ai_backend
.\venv\Scripts\python.exe -m uvicorn main:app --reload
```
The backend will run on `http://127.0.0.1:8000`.

---

## 🔗 Integrated Backend Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Backend health check & connectivity status |
| `POST` | `/agent/chat` | LangChain + MCP tool agent conversation |
| `POST` | `/chat` | RAG company knowledge question fallback |
| `GET` | `/courses` | Dynamically fetches course list for registration dropdown |
| `GET` | `/courses/{course_id}` | Fetches individual course details & syllabus modules |
| `POST` | `/chatbot/register-interest` | Submits student name, email, phone & course_id |
| `POST` | `/payments/create-checkout-session` | Creates Stripe Checkout Session using `registration_id` |
