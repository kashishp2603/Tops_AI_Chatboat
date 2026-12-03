# TOPS Technologies Admin Panel Frontend

Enterprise administrative console for TOPS Technologies built with React, Vite, and Tailwind CSS.

## 🚀 Running on Port 3001

The application is configured to strictly bind to **`http://localhost:3001/`**.

```bash
# 1. Navigate to admin frontend
cd tops_admin_frontend

# 2. Start Vite development server on port 3001
npm run dev
```

Alternatively, you can run:
```bash
npx vite --port 3001 --strictPort
```

## 🏗️ Production Build
```bash
npm run build
```
Generates production-optimized static assets in the `dist/` directory.

## 🎨 Theme & Palette
The admin panel features a **100% full-surface Dark Theme**:
- **Background**: `#0b0f17` (Deep Charcoal Slate)
- **Sidebar**: `#070a0f` (Dark Obsidian)
- **Card Surfaces**: `#111726` (Midnight Navy)
- **Borders & Dividers**: `#1e293b`
- **Accents**: Subtle Indigo, Blue, Emerald, Amber, and Rose for telemetry and status indicators.

## 🔗 Integrated Backend Endpoints (FastAPI on Port 8000)
- **Auth**: `POST /admin/login`, `GET /admin/me`
- **Dashboard**: `GET /admin/dashboard`
- **Students**: `GET /admin/students`, `GET /admin/students/{id}`, `POST /students`, `PUT /students/{id}`, `DELETE /students/{id}`
- **Courses**: `GET /courses`, `GET /courses/{id}`, `POST /admin/courses`, `PUT /admin/courses/{id}`, `PATCH /admin/courses/{id}/archive`, `PATCH /admin/courses/{id}/activate`
- **Modules**: `GET /courses/{id}/modules`, `POST /admin/courses/{id}/modules`, `PUT /admin/modules/{id}`, `DELETE /admin/modules/{id}`
- **Registrations**: `GET /admin/registrations`, `GET /admin/registrations/{id}`
- **Payments**: `GET /admin/payments`, `GET /admin/payments/{id}`
- **Reports**: `GET /admin/reports/overview`
