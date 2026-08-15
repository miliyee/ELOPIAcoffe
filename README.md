# Restaurant Management System

A professional, production-ready restaurant management platform with customer-facing QR code ordering, real-time kitchen display, comprehensive admin dashboard, and secure role-based access control.

## Features

### Public Customer Interface
- QR code-based table identification
- Digital menu with categories and images
- Real-time order placement
- Waiter call system with real-time notifications
- Robot service request integration
- Customer feedback system

### Internal Management Platform
- **Admin Dashboard**: Revenue analytics, order tracking, system configuration
- **Waiter/Host Dashboard**: Table management, order creation, service requests
- **Kitchen Display System (KDS)**: Real-time order management with preparation tracking
- **Finance Dashboard**: Payment approval, transaction history, financial reporting
- **Comprehensive Audit Logs**: Track all system actions and financial transactions

### Core Capabilities
- Secure JWT-based authentication
- Role-based access control (Admin, Waiter, Host, Kitchen, Finance, Robot Operator)
- Real-time notifications via WebSocket
- Audit logging for compliance and security
- Complete order lifecycle management
- Financial transaction integrity
- QR code generation and table management
- Responsive design for mobile, tablet, and desktop
- Dark/light mode support

## Architecture

### Technology Stack
- **Frontend**: React 18 + TypeScript + Vite
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL
- **Real-time**: Socket.io
- **Authentication**: JWT with refresh tokens
- **Styling**: Tailwind CSS

### Project Structure
```
restaurant-management-system/
├── packages/
│   ├── backend/
│   │   ├── src/
│   │   │   ├── config/
│   │   │   ├── controllers/
│   │   │   ├── database/
│   │   │   ├── middleware/
│   │   │   ├── models/
│   │   │   ├── routes/
│   │   │   ├── services/
│   │   │   ├── types/
│   │   │   ├── utils/
│   │   │   └── app.ts
│   │   ├── migrations/
│   │   └── package.json
│   └── frontend/
│       ├── src/
│       │   ├── components/
│       │   ├── pages/
│       │   ├── hooks/
│       │   ├── services/
│       │   ├── types/
│       │   ├── utils/
│       │   ├── styles/
│       │   └── App.tsx
│       └── package.json
├── package.json
└── README.md
```

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm or pnpm

### Installation

```bash
# Install dependencies
npm install

# Setup environment variables
cp packages/backend/.env.example packages/backend/.env
cp packages/frontend/.env.example packages/frontend/.env

# Run database migrations
npm run migrate -w backend

# Seed demo data
npm run seed -w backend

# Start development servers
npm run dev
```

### Development

Backend runs on `http://localhost:3001`
Frontend runs on `http://localhost:5173`

## Security

- All API endpoints are protected with JWT authentication
- Role-based authorization enforced on the backend
- Password hashing with bcrypt
- CSRF protection
- Input validation and sanitization
- Audit logging for all critical actions
- Financial transaction integrity checks

## Database Schema

The system uses a relational PostgreSQL database with the following core entities:
- Users, Roles, Permissions
- Restaurants, Branches
- Tables, QR Codes, Table Sessions
- Menu Categories, Menu Items, Variants, Add-ons
- Orders, Order Items, Order Status History
- Kitchen Tickets
- Payments, Payment Transactions
- Waiter Requests, Robot Requests
- Notifications, Feedback, Audit Logs

## API Documentation

API documentation is available at `http://localhost:3001/api/docs`

## Testing

```bash
npm run test
```

## Deployment

See deployment documentation in `docs/deployment.md`

## License

Proprietary - Restaurant Management System
