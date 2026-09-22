# Quick Start - Frontend Demo (No Database Required)

This guide will get the Restaurant Management System running locally for demonstration purposes.

## Prerequisites

- Node.js 18+
- npm (comes with Node.js)

## Installation

```bash
cd restaurant-management-system
npm install --legacy-peer-deps
```

## Run Frontend Only (Demo Mode)

The frontend can run independently for UI/UX demonstration:

```bash
cd packages/frontend
npm run dev
```

Frontend will be available at: **http://localhost:5173**

### Demo Credentials (for testing login UI)
- Email: admin@restaurant.com
- Password: Admin123!@

## Run Backend (API Server)

To run the backend API server without a database:

```bash
cd packages/backend
npm run dev
```

Backend API will run on: **http://localhost:3001**

**Note:** Without PostgreSQL, the backend will accept connections but won't persist data. This is sufficient for API testing and frontend integration testing.

## Full Stack with Database (Requires PostgreSQL)

If you have PostgreSQL 14+ installed:

```bash
# 1. Create database
createdb restaurant_db

# 2. Run migrations
npm run migrate -w backend

# 3. Seed demo data
npm run seed -w backend

# 4. Run everything
npm run dev
```

## Project Structure for Development

```
restaurant-management-system/
├── packages/
│   ├── backend/        # Express API (requires PostgreSQL)
│   └── frontend/       # React app (works standalone)
├── README.md           # Main documentation
├── SETUP.md            # Full setup guide
└── ARCHITECTURE.md     # System design
```

## Frontend Features Demo

The frontend demonstrates:
- ✅ Authentication UI
- ✅ Dashboard layout
- ✅ Navigation sidebar
- ✅ Protected routes
- ✅ Form components
- ✅ Responsive design
- ✅ Role-based navigation

## Backend API Endpoints

When backend is running, available endpoints include:

```
POST   /api/auth/login
POST   /api/auth/register
POST   /api/auth/refresh
GET    /api/auth/me
POST   /api/tables
GET    /api/tables/branch/:branchId
GET    /api/menu/categories/:restaurantId
POST   /api/orders
GET    /api/orders/:id
POST   /api/payments/:id/approve
... and 40+ more endpoints
```

See SETUP.md for complete API reference.

## Troubleshooting

### npm install fails
```bash
npm install --legacy-peer-deps --force
```

### Port 5173 already in use
```bash
# Backend: Change PORT in packages/backend/.env
# Frontend: Change port in packages/frontend/vite.config.ts
```

### Module not found errors
```bash
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps
```

## Next Steps

1. **Explore the UI** - Navigate frontend at http://localhost:5173
2. **Read Documentation** - See ARCHITECTURE.md for system design
3. **Setup Database** - Follow SETUP.md for full PostgreSQL setup
4. **Build Features** - Use PROJECT_SUMMARY.md for development roadmap

## Architecture Overview

```
Frontend (React, Vite)
    ↓ HTTP/WebSocket
Backend (Express, Node.js)
    ↓ TCP/SQL (when connected)
Database (PostgreSQL - optional)
```

## Important Notes

- **Frontend-only**: Fully functional UI for demonstration
- **Frontend + Backend**: API testing without persistence
- **Full Stack**: Add PostgreSQL for data persistence
- **Development**: All code is TypeScript with full type safety

## Support

- Frontend Issues: Check `packages/frontend/README.md`
- Backend Issues: Check `packages/backend/README.md`
- Setup Issues: Check `SETUP.md` for detailed instructions
- Architecture: Check `ARCHITECTURE.md` for system design

---

**Estimated setup time:** 5-10 minutes (frontend only) or 15-20 minutes (with backend)
