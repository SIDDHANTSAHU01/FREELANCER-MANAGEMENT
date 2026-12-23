# TalentBridge — Full-Stack Freelance Collaboration, Real-Time Analytics & Governance Platform (MERN)

**TalentBridge** is a production-styled MERN platform built for seamless freelance collaboration, featuring **Real-Time Analytics**, a **Role-Based Admin Governance Console**, **Authenticated Socket.IO Workspaces**, **Kanban Task Management**, and **Stripe / Demo Escrow Invoicing**.

---

## Key Features

- **Role-Based Access Control (RBAC)**: Three distinct roles (`client`, `freelancer`, `admin`) enforced across REST API middleware, JWT-authenticated Socket.IO handshakes, and React route guards.
- **Real-Time Analytics Dashboard**:
  - 6-month Gross vs. Net revenue/spend SVG trend charts via MongoDB aggregation pipelines.
  - Proposal win-rate, Kanban task throughput, project lifecycle breakdown, and live WebSocket refresh on payments/tasks.
- **Admin Governance & Telemetry Panel**:
  - Live WebSocket connection counter (`analytics:presence`) & real-time event pulse (`analytics:pulse`).
  - Platform GMV and 5% fee accounting, category demand analytics.
  - User governance (verify/unverify, suspend/activate, role assignment), dispute arbitration, and real-time security audit trail (`AuditLog`).
- **Private Project Workspaces**:
  - Real-time Kanban task board (`todo`, `in_progress`, `review`, `done`) synced across members via Socket.IO.
  - Deliverable uploads (Cloudinary when configured, automatic local `/uploads` fallback) with client approval/revision workflow.
  - Encrypted JWT-authenticated Socket.IO project chat with live typing indicators.
- **Invoicing & Checkout**:
  - Freelancers generate milestone invoices (automatic 5% platform fee calculation); clients pay via Stripe Checkout or built-in Demo Escrow mode.
- **Social Network & Direct Messaging**:
  - Network feed (updates, showcases, hiring posts), likes/comments, user connections, LinkedIn-style profiles with reviews, and real-time direct messaging.

---

## Tech Stack

- **Frontend:** React 19, Vite, React Router v7, Tailwind CSS v4, Axios, Socket.IO Client, Lucide Icons
- **Backend:** Node.js, Express 5, Mongoose (MongoDB), Socket.IO, JWT, bcryptjs, Zod, Helmet, Express Rate Limit, Multer, Cloudinary, Stripe

---

## Quick Start

### 1. Backend Setup
```bash
cd talentbridge-mern/server
npm install
cp .env.example .env
# Ensure MongoDB is running locally or set MONGODB_URI in .env
npm run seed
npm run dev
```

### 2. Frontend Setup
```bash
cd talentbridge-mern/client
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`.

### Seeded Demo Accounts (Password: `Password123!`)
- **Admin:** `admin@talentbridge.dev`
- **Client:** `client@talentbridge.dev`
- **Freelancer:** `freelancer@talentbridge.dev`

---

## Automated Verification
```bash
cd talentbridge-mern/server
npm test

cd ../client
npm run build
```

---

## Resume / CV Bullet Points (Ready to Customize)
- Architected **TalentBridge**, a full-stack MERN freelance collaboration & analytics platform supporting 3 RBAC roles (`client`, `freelancer`, `admin`) with Zod validation, Helmet security headers, and Express rate limiting.
- Engineered a **Real-Time Analytics & Admin Governance Console** using MongoDB aggregation pipelines and JWT-authenticated **Socket.IO** rooms to stream live user presence, GMV telemetry, and security audit logs.
- Built private multi-member project workspaces featuring a **real-time Kanban board**, **deliverable approval pipeline** (Cloudinary + local disk fallback), **typing-aware WebSocket chat**, and **Stripe/Escrow milestone invoicing**.
