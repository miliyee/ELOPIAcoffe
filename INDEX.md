# Restaurant Management System - Documentation Index

## Quick Navigation

### 📚 Main Documentation

1. **[README.md](./README.md)** - Project overview and features
   - Feature highlights
   - Architecture overview
   - Getting started guide
   - Technology stack

2. **[SETUP.md](./SETUP.md)** - Installation and configuration
   - Prerequisites
   - Environment setup
   - Database migration
   - Demo credentials
   - Troubleshooting

3. **[PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md)** - What's been built
   - Implementation status
   - Built components
   - API endpoints
   - Next steps
   - Timeline estimates

4. **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Technical design
   - System architecture
   - Backend design patterns
   - Frontend architecture
   - Data flow examples
   - Scaling strategy

5. **[OPERATIONS.md](./OPERATIONS.md)** - Deployment & operations
   - Production deployment
   - Database management
   - Monitoring & logging
   - Troubleshooting guide
   - Disaster recovery

## Quick Start Checklist

```bash
# 1. Clone and install
git clone <repo>
npm install

# 2. Setup environment
cp packages/backend/.env.example packages/backend/.env
cp packages/frontend/.env.example packages/frontend/.env

# 3. Initialize database
npm run migrate -w backend
npm run seed -w backend

# 4. Start development
npm run dev

# 5. Access
# Frontend: http://localhost:5173
# Backend:  http://localhost:3001
```

**Demo Login:** admin@restaurant.com / Admin123!@

## Project Structure

### Backend
```
packages/backend/src/
├── app.ts                 # Express application
├── config/
│   ├── database.ts       # PostgreSQL connection
│   └── jwt.ts            # JWT configuration
├── middleware/           # Auth, error handling
├── routes/               # API endpoints (12 files)
├── services/             # Business logic (3 files)
├── database/             # Schema, migrations
├── types/                # TypeScript definitions
└── utils/                # Auth, validators
```

### Frontend
```
packages/frontend/src/
├── App.tsx              # Route configuration
├── main.tsx             # Entry point
├── components/          # Layout, ProtectedRoute
├── pages/               # Page components (8 files)
├── services/            # API client
├── store/               # Zustand auth store
├── types/               # TypeScript definitions
└── styles/              # Global CSS with Tailwind
```

## Core Modules

### Authentication & Authorization
- **File:** `packages/backend/src/services/AuthService.ts`
- **Endpoints:** POST /auth/login, /auth/register, /auth/refresh
- **Features:** JWT tokens, password hashing, role validation

### Table Management
- **File:** `packages/backend/src/routes/tableRoutes.ts`
- **Features:** Create/update tables, QR code assignment, waiter assignment
- **Real-time:** Socket rooms for table events

### Menu Management
- **Files:** `packages/backend/src/routes/menuRoutes.ts`
- **Features:** Categories, items, variants, add-ons
- **Admin:** Full menu configuration

### Order Lifecycle
- **Files:** 
  - `packages/backend/src/services/OrderService.ts`
  - `packages/backend/src/routes/orderRoutes.ts`
  - `packages/backend/src/routes/kitchenRoutes.ts`
- **State Machine:** DRAFT → SUBMITTED → RECEIVED → ACCEPTED → PREPARING → READY → SERVED → COMPLETED
- **Real-time:** Kitchen ticket notifications

### Payment Processing
- **File:** `packages/backend/src/routes/paymentRoutes.ts`
- **Features:** Payment creation, approval workflow, financial reporting
- **Financial:** Total Asset calculation

### Feedback System
- **File:** `packages/backend/src/routes/feedbackRoutes.ts`
- **Features:** Customer ratings, analytics

### Audit & Compliance
- **File:** `packages/backend/src/services/AuditService.ts`
- **Features:** Immutable audit logs, action tracking

## API Documentation

### Authentication Endpoints
- `POST /api/auth/login` - Login with email/password
- `POST /api/auth/register` - Create new user
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/change-password` - Change password
- `GET /api/auth/me` - Get current user

### Table Endpoints
- `GET /api/tables/branch/:branchId` - List tables
- `GET /api/tables/qr/:code` - Identify table by QR code
- `POST /api/tables` - Create table
- `PUT /api/tables/:id` - Update table
- `POST /api/tables/:id/assign-waiter` - Assign waiter

### Full API Reference
See [SETUP.md - API Documentation](./SETUP.md#api-documentation) for complete endpoint list

## Database Schema

**Key Tables:**
- `users` - User accounts with roles
- `restaurants` - Multi-tenant support
- `branches` - Restaurant locations
- `tables` - Seating assignments
- `qr_codes` - Table identification
- `menu_categories` - Food categories
- `menu_items` - Individual items
- `orders` - Customer orders
- `order_items` - Order line items
- `kitchen_tickets` - Preparation tracking
- `payments` - Financial transactions
- `notifications` - Real-time alerts
- `feedback` - Customer ratings
- `audit_logs` - Action tracking

See [ARCHITECTURE.md - Database Schema](./ARCHITECTURE.md#database-schema) for details

## Development Workflow

### Running Development Servers
```bash
npm run dev          # Both backend and frontend
npm run dev -w backend    # Backend only
npm run dev -w frontend   # Frontend only
```

### Building for Production
```bash
npm run build        # Build both
npm run build -w backend  # Backend only
npm run build -w frontend # Frontend only
```

### Running Tests
```bash
npm run test         # All tests
npm run test -w backend   # Backend tests
npm run test -w frontend  # Frontend tests
```

### Linting
```bash
npm run lint -w backend
npm run lint -w frontend
```

## Important Files

### Configuration
- `packages/backend/.env.example` - Backend configuration template
- `packages/frontend/.env.example` - Frontend configuration template
- `packages/backend/tsconfig.json` - Backend TypeScript config
- `packages/frontend/tsconfig.json` - Frontend TypeScript config

### Database
- `packages/backend/src/database/schema.sql` - Full database schema
- `packages/backend/src/database/migrate.ts` - Migration runner
- `packages/backend/src/database/seed.ts` - Demo data seed

### Types & Interfaces
- `packages/backend/src/types/index.ts` - Backend types
- `packages/frontend/src/types/index.ts` - Frontend types

## Common Tasks

### Add a New API Endpoint

1. Define route in `packages/backend/src/routes/`
2. Add handler function or use existing service
3. Add validation schema in `packages/backend/src/utils/validators.ts`
4. Add corresponding API call in `packages/frontend/src/services/api.ts`
5. Test with API client

### Create a New Page

1. Create component in `packages/frontend/src/pages/`
2. Add route in `packages/frontend/src/App.tsx`
3. Add navigation item in `packages/frontend/src/components/Layout/Sidebar.tsx`
4. Implement with placeholder content first
5. Fetch data from API
6. Build UI components

### Add Database Migration

1. Update `packages/backend/src/database/schema.sql`
2. Run migration: `npm run migrate -w backend`
3. Update seed data if needed

### Deploy to Production

1. See [OPERATIONS.md - Production Deployment](./OPERATIONS.md#production-deployment-checklist)
2. Configure environment variables
3. Run migrations
4. Build application
5. Start server with Node.js or Docker

## Troubleshooting

### Common Issues
- **Database Connection Error** → Check PostgreSQL running, credentials in .env
- **Port Already in Use** → Change PORT in .env or kill process
- **Missing Environment Variables** → Copy .env.example and fill values
- **Build Errors** → Ensure Node 18+, npm dependencies installed

See [SETUP.md - Troubleshooting](./SETUP.md#troubleshooting) for detailed guides

## Support Resources

### Documentation Links
- Backend API Documentation (when deployed): `/api/docs`
- Full Architecture Guide: [ARCHITECTURE.md](./ARCHITECTURE.md)
- Operations Guide: [OPERATIONS.md](./OPERATIONS.md)
- Setup Instructions: [SETUP.md](./SETUP.md)

### External Resources
- Express.js: https://expressjs.com/
- React: https://react.dev/
- PostgreSQL: https://www.postgresql.org/
- Socket.io: https://socket.io/
- Tailwind CSS: https://tailwindcss.com/

## Version Information

- Node.js: 18+
- PostgreSQL: 14+
- React: 18
- Express: 4.18
- TypeScript: 5.2

## License

Proprietary - Restaurant Management System

## Contributing

This is a foundational project. See [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md#next-steps-for-development) for upcoming features and development phases.

---

**Last Updated:** August 15, 2026

**Status:** ✅ Foundation Complete - Ready for Feature Development
