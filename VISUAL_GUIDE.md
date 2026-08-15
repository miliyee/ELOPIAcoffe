# Visual Project Guide

## Project Directory Structure

```
restaurant-management-system/
│
├── 📄 README.md                 ← Start here! Project overview
├── 📄 SETUP.md                  ← Installation & configuration
├── 📄 ARCHITECTURE.md           ← Technical design & patterns
├── 📄 OPERATIONS.md             ← Deployment & operations
├── 📄 PROJECT_SUMMARY.md        ← What's been built
├── 📄 INDEX.md                  ← Documentation index
├── 📄 VISUAL_GUIDE.md           ← This file
│
├── package.json                 ← Root workspace config
└── packages/
    │
    ├─── backend/                ← Express.js API Server
    │    ├── src/
    │    │   ├── 🔧 app.ts              ← Express application entry
    │    │   │
    │    │   ├── config/
    │    │   │   ├── 🔌 database.ts     ← PostgreSQL connection pool
    │    │   │   └── 🔑 jwt.ts          ← JWT token management
    │    │   │
    │    │   ├── middleware/
    │    │   │   ├── 🔐 auth.ts         ← Authentication & authorization
    │    │   │   └── ⚠️ errorHandler.ts  ← Global error handling
    │    │   │
    │    │   ├── routes/                ← API Endpoints (12 files)
    │    │   │   ├── authRoutes.ts      ← Authentication (5 endpoints)
    │    │   │   ├── tableRoutes.ts     ← Table management (6 endpoints)
    │    │   │   ├── menuRoutes.ts      ← Menu management (5 endpoints)
    │    │   │   ├── orderRoutes.ts     ← Order operations (5 endpoints)
    │    │   │   ├── kitchenRoutes.ts   ← Kitchen workflow (4 endpoints)
    │    │   │   ├── paymentRoutes.ts   ← Payment processing (6 endpoints)
    │    │   │   ├── feedbackRoutes.ts  ← Feedback collection (3 endpoints)
    │    │   │   ├── userRoutes.ts      ← User management (6 endpoints)
    │    │   │   ├── notificationRoutes.ts ← Notifications (4 endpoints)
    │    │   │   ├── adminRoutes.ts     ← Admin dashboards (3 endpoints)
    │    │   │   └── auditRoutes.ts     ← Audit logging (2 endpoints)
    │    │   │
    │    │   ├── services/              ← Business Logic (3 files)
    │    │   │   ├── AuthService.ts     ← Auth logic (register, login, refresh)
    │    │   │   ├── OrderService.ts    ← Order processing (create, submit)
    │    │   │   └── AuditService.ts    ← Audit logging
    │    │   │
    │    │   ├── database/
    │    │   │   ├── 📋 schema.sql      ← Complete database schema (30+ tables)
    │    │   │   ├── 🔄 migrate.ts      ← Migration runner
    │    │   │   └── 🌱 seed.ts         ← Demo data seeder
    │    │   │
    │    │   ├── types/
    │    │   │   └── 📝 index.ts        ← TypeScript definitions (all types)
    │    │   │
    │    │   └── utils/
    │    │       ├── 🔐 auth.ts         ← Password hashing & validation
    │    │       └── ✓ validators.ts    ← Input validation schemas
    │    │
    │    ├── package.json         ← Backend dependencies
    │    ├── tsconfig.json        ← TypeScript configuration
    │    ├── .env.example         ← Environment template
    │    └── README.md            ← Backend setup guide
    │
    └─── frontend/               ← React Web Application
         ├── src/
         │   ├── 🎬 main.tsx              ← React entry point
         │   ├── 🗺️ App.tsx               ← Route configuration
         │   │
         │   ├── components/
         │   │   ├── Layout/
         │   │   │   └── Sidebar.tsx      ← Navigation sidebar
         │   │   └── ProtectedRoute.tsx   ← Route authorization
         │   │
         │   ├── pages/                   ← Page Components (8 files)
         │   │   ├── LoginPage.tsx        ← Authentication page
         │   │   ├── DashboardPage.tsx    ← Main dashboard (implemented)
         │   │   ├── TablesPage.tsx       ← Table management (placeholder)
         │   │   ├── MenuPage.tsx         ← Menu configuration (placeholder)
         │   │   ├── OrdersPage.tsx       ← Order management (placeholder)
         │   │   ├── KitchenPage.tsx      ← Kitchen display (placeholder)
         │   │   ├── FinancePage.tsx      ← Finance reports (placeholder)
         │   │   └── CustomersPage.tsx    ← Customer ordering (placeholder)
         │   │
         │   ├── services/
         │   │   └── api.ts              ← API client & endpoints
         │   │
         │   ├── store/
         │   │   └── authStore.ts        ← Zustand auth store
         │   │
         │   ├── types/
         │   │   └── index.ts            ← TypeScript definitions
         │   │
         │   └── styles/
         │       └── globals.css         ← Global Tailwind CSS
         │
         ├── 📄 index.html        ← HTML entry
         ├── package.json         ← Frontend dependencies
         ├── tsconfig.json        ← TypeScript configuration
         ├── vite.config.ts       ← Vite configuration
         ├── tailwind.config.js   ← Tailwind configuration
         ├── postcss.config.js    ← PostCSS configuration
         ├── .env.example         ← Environment template
         └── README.md            ← Frontend setup guide
```

## Key Files Reference

### Backend Core

| File | Purpose | Status |
|------|---------|--------|
| `src/app.ts` | Express server setup | ✅ Complete |
| `src/config/database.ts` | DB connection pool | ✅ Complete |
| `src/config/jwt.ts` | JWT token handling | ✅ Complete |
| `src/middleware/auth.ts` | Auth & authorization | ✅ Complete |
| `src/types/index.ts` | TypeScript definitions | ✅ Complete |
| `src/database/schema.sql` | Database schema | ✅ Complete |

### Backend Routes (50+ Endpoints)

| Route File | Endpoints | Status |
|-----------|-----------|--------|
| `authRoutes.ts` | 5 endpoints | ✅ Complete |
| `tableRoutes.ts` | 6 endpoints | ✅ Complete |
| `menuRoutes.ts` | 5 endpoints | ✅ Complete |
| `orderRoutes.ts` | 5 endpoints | ✅ Complete |
| `kitchenRoutes.ts` | 4 endpoints | ✅ Complete |
| `paymentRoutes.ts` | 6 endpoints | ✅ Complete |
| `feedbackRoutes.ts` | 3 endpoints | ✅ Complete |
| `userRoutes.ts` | 6 endpoints | ✅ Complete |
| `notificationRoutes.ts` | 4 endpoints | ✅ Complete |
| `adminRoutes.ts` | 3 endpoints | ✅ Complete |
| `auditRoutes.ts` | 2 endpoints | ✅ Complete |

### Frontend Pages

| Page | Purpose | Status |
|------|---------|--------|
| `LoginPage.tsx` | User authentication | ✅ Functional |
| `DashboardPage.tsx` | Admin overview | ✅ Functional |
| `TablesPage.tsx` | Table management | ⚡ Structure ready |
| `MenuPage.tsx` | Menu management | ⚡ Structure ready |
| `OrdersPage.tsx` | Order management | ⚡ Structure ready |
| `KitchenPage.tsx` | Kitchen display | ⚡ Structure ready |
| `FinancePage.tsx` | Finance reports | ⚡ Structure ready |
| `CustomersPage.tsx` | QR ordering | ⚡ Structure ready |

**Legend:** ✅ Complete | ⚡ Placeholder structure ready | 🔧 In progress

## Database Schema Map

### User Management Tables
```
users ←→ roles
  │
  ├─→ restaurants
  ├─→ branches
  └─→ audit_logs
```

### Restaurant Operation Tables
```
restaurants ←→ branches ←→ tables ←→ qr_codes
                │            │
                │            ├─→ table_sessions
                │            ├─→ waiter_requests
                │            └─→ robot_requests
                │
                └─→ menu_categories
                    ├─→ menu_items
                    │   ├─→ menu_variants
                    │   └─→ menu_add_ons
                    │
                    └─→ orders
                        ├─→ order_items
                        │   └─→ order_item_add_ons
                        │
                        ├─→ order_status_history
                        ├─→ kitchen_tickets
                        ├─→ payments
                        │   └─→ payment_transactions
                        └─→ feedback
```

### Audit & Support Tables
```
audit_logs        (all user actions)
notifications     (real-time alerts)
restaurant_settings (configuration)
```

## API Endpoint Map

### Auth Flow
```
POST /api/auth/login
    ↓
Returns: { user, accessToken, refreshToken }
    ↓
POST /api/auth/refresh (on expiry)
    ↓
All requests: Authorization: Bearer {accessToken}
```

### Order Workflow
```
POST /api/orders (create)
    ↓
POST /api/orders/:id/submit (submit to kitchen)
    ↓
GET /api/kitchen/tickets (kitchen view)
    ↓
POST /api/kitchen/tickets/:id/accept (accept)
    ↓
POST /api/kitchen/tickets/:id/start (start prep)
    ↓
POST /api/kitchen/tickets/:id/complete (ready)
    ↓
POST /api/payments (create payment)
    ↓
POST /api/payments/:id/approve (finance approval)
```

### Payment Flow
```
Order Completed
    ↓
POST /api/payments (create payment record)
    ↓
GET /api/payments/pending (finance view)
    ↓
POST /api/payments/:id/approve (approve payment)
    ↓
Update Total Asset
    ↓
GET /api/payments/analytics/total-asset (financial summary)
```

## Component Architecture

### Frontend Component Tree
```
App
├── Router
│   ├── Public Routes
│   │   ├── /login → LoginPage
│   │   └── /table/:id → CustomersPage
│   │
│   └── Protected Routes (with ProtectedRoute wrapper)
│       ├── /dashboard → DashboardPage
│       ├── /tables → TablesPage
│       ├── /menu → MenuPage
│       ├── /orders → OrdersPage
│       ├── /kitchen → KitchenPage
│       ├── /finance → FinancePage
│       └── ... (more routes)
│
└── Sidebar (role-based navigation)
```

## Technology Stack Visualization

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React)                          │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Components (TSX) → Pages → App.tsx → main.tsx        │   │
│  │ State: Zustand (authStore)                           │   │
│  │ Styles: Tailwind CSS + globals.css                   │   │
│  │ HTTP: Axios with interceptors                        │   │
│  │ Real-time: Socket.io client                          │   │
│  └──────────────────────────────────────────────────────┘   │
│                        ↓ HTTP/WS                             │
├─────────────────────────────────────────────────────────────┤
│                    Backend (Express)                         │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Routes → Middleware → Handlers → Services            │   │
│  │ Auth: JWT + bcrypt                                   │   │
│  │ Validation: Zod schemas                              │   │
│  │ Error: Custom AppError class                         │   │
│  │ Real-time: Socket.io server                          │   │
│  └──────────────────────────────────────────────────────┘   │
│                        ↓ TCP/SQL                             │
├─────────────────────────────────────────────────────────────┤
│                    Database (PostgreSQL)                     │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ 30+ Tables │ Relationships │ Indexes │ Constraints   │   │
│  │ Audit Trail │ Soft Delete │ Transaction Support     │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

## User Roles & Permissions

```
Admin
├── Full system access
├── User management
├── Menu management
├── Table management
├── Financial reporting
└── Audit log access

Waiter
├── View assigned tables
├── Create/edit orders
├── Receive service calls
├── Receive kitchen updates
└── Mark orders served

Host
├── Table management
├── Create orders
└── Receive notifications

Kitchen
├── View kitchen tickets
├── Accept orders
├── Start preparation
├── Mark orders complete
└── Report issues

Finance
├── Review pending payments
├── Approve/reject payments
├── Financial reporting
└── Total asset tracking

Robot Operator
├── Manage robot requests
└── Dispatch robot
```

## Data Flow Diagrams

### Customer Order to Kitchen

```
┌──────────────────────┐
│  Customer scans QR   │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ System identifies    │
│ table & restaurant   │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Fetch menu & items   │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Customer adds items  │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Submit order         │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Order created (DRAFT)│
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Waiter submits       │
│ order to kitchen     │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Kitchen ticket       │
│ created (NEW)        │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Real-time            │
│ notification sent    │
│ to kitchen           │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Chef sees order      │
│ on kitchen display   │
└──────────────────────┘
```

### Payment Approval Flow

```
┌──────────────────────┐
│ Order completed      │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Create payment       │
│ record (PENDING)     │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Finance reviews      │
│ pending payments     │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Finance approves/    │
│ rejects payment      │
└──────────┬───────────┘
           │
           ├─ (Approved)
           │   ├─→ Payment transaction recorded
           │   ├─→ Order status → COMPLETED
           │   ├─→ Total Asset updated
           │   └─→ Socket notification sent
           │
           └─ (Rejected)
               └─→ Return to PAYMENT_PENDING
```

## Deployment Architecture

```
Development
├── Frontend: npm run dev → localhost:5173
├── Backend: npm run dev → localhost:3001
└── Database: Local PostgreSQL

Staging
├── Docker containers
├── Separate DB instance
└── CI/CD pipeline

Production
├── Load balanced servers
├── Database replicas
├── CDN for static files
├── Monitoring & logging
└── Automated backups
```

## File Statistics

- **Backend TypeScript Files:** ~15 files
- **Frontend React Components:** ~12 files
- **API Routes:** 12 route files with 50+ endpoints
- **Database Tables:** 30+ tables with proper relationships
- **Documentation:** 7 comprehensive guide files
- **Configuration Files:** Multiple config files for dev/prod

## Quick Reference

### Install & Run
```bash
npm install                  # Install all dependencies
npm run migrate -w backend  # Initialize database
npm run seed -w backend     # Add demo data
npm run dev                 # Start development
```

### Access Points
- Frontend: http://localhost:5173
- Backend: http://localhost:3001
- Database: postgresql://localhost:5432/restaurant_db

### Demo Credentials
- Email: admin@restaurant.com
- Password: Admin123!@

### Key Commands
```bash
npm run build               # Production build
npm run start               # Start server
npm run test                # Run tests
npm run lint                # Check code quality
```

---

This visual guide provides a complete overview of the project structure, components, and data flow. For detailed information, refer to the corresponding documentation files.
