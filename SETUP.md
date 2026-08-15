# Restaurant Management System - Setup Guide

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm or pnpm
- Git

## Project Structure

This is a monorepo with two workspaces:
- `packages/backend` - Express.js API server
- `packages/frontend` - React.js web application

## Installation & Setup

### 1. Clone & Install Dependencies

```bash
cd restaurant-management-system
npm install
```

### 2. Configure Environment Variables

#### Backend Configuration

```bash
# Copy and edit backend environment
cp packages/backend/.env.example packages/backend/.env
```

Edit `packages/backend/.env`:
```
NODE_ENV=development
PORT=3001
HOST=localhost

DB_HOST=localhost
DB_PORT=5432
DB_NAME=restaurant_db
DB_USER=postgres
DB_PASSWORD=postgres

JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-in-production
JWT_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

CORS_ORIGIN=http://localhost:5173
```

#### Frontend Configuration

```bash
# Copy and edit frontend environment
cp packages/frontend/.env.example packages/frontend/.env
```

Edit `packages/frontend/.env`:
```
VITE_API_URL=http://localhost:3001/api
VITE_SOCKET_URL=http://localhost:3001
```

### 3. Setup PostgreSQL Database

```bash
# Create database
createdb restaurant_db

# Connect to database
psql -U postgres -d restaurant_db
```

### 4. Run Database Migrations

```bash
npm run migrate -w backend
```

This will:
- Create all tables
- Setup relationships and indexes
- Create necessary extensions

### 5. Seed Demo Data

```bash
npm run seed -w backend
```

This creates:
- Sample restaurant and branches
- Demo users with different roles
- Sample menu categories and items
- Demo tables with QR codes
- Example orders and transactions

## Development

### Start Development Servers

```bash
# Terminal 1 - Run both backend and frontend
npm run dev

# Or run separately:
# Terminal 1 - Backend
npm run dev -w backend

# Terminal 2 - Frontend
npm run dev -w frontend
```

- Backend API: `http://localhost:3001`
- Frontend: `http://localhost:5173`

### Build for Production

```bash
npm run build
```

This will:
- Build the backend (TypeScript → JavaScript)
- Build the frontend (React → optimized bundle)

### Start Production Server

```bash
npm run start
```

## Demo Credentials

After seeding, use these credentials to login:

**Admin**
- Email: admin@restaurant.com
- Password: Admin123!@

**Waiter**
- Email: waiter@restaurant.com
- Password: Waiter123!@

**Kitchen**
- Email: kitchen@restaurant.com
- Password: Kitchen123!@

**Finance**
- Email: finance@restaurant.com
- Password: Finance123!@

**Host**
- Email: host@restaurant.com
- Password: Host123!@

## API Documentation

### Authentication Endpoints

```
POST   /api/auth/login               - Login
POST   /api/auth/register            - Register
POST   /api/auth/refresh             - Refresh tokens
POST   /api/auth/change-password     - Change password
GET    /api/auth/me                  - Get current user
```

### Table Endpoints

```
GET    /api/tables/branch/:branchId        - Get all tables
GET    /api/tables/qr/:code                - Get table by QR code
GET    /api/tables/:tableId                - Get table details
POST   /api/tables                         - Create table (Admin)
PUT    /api/tables/:tableId                - Update table (Admin/Host)
DELETE /api/tables/:tableId                - Delete table (Admin)
POST   /api/tables/:tableId/assign-waiter  - Assign waiter (Admin/Host)
```

### Menu Endpoints

```
GET    /api/menu/categories/:restaurantId     - Get categories
GET    /api/menu/items/category/:categoryId   - Get items by category
GET    /api/menu/items/restaurant/:restaurantId - Get all items
POST   /api/menu/categories                   - Create category (Admin)
POST   /api/menu/items                        - Create item (Admin)
PUT    /api/menu/items/:itemId                - Update item (Admin)
```

### Order Endpoints

```
POST   /api/orders                   - Create order
GET    /api/orders/:orderId          - Get order
GET    /api/orders/table/:tableId    - Get orders by table
POST   /api/orders/:orderId/submit   - Submit order
```

### Kitchen Endpoints

```
GET    /api/kitchen/tickets/branch/:branchId       - Get kitchen tickets
POST   /api/kitchen/tickets/:ticketId/accept       - Accept ticket
POST   /api/kitchen/tickets/:ticketId/start        - Start preparing
POST   /api/kitchen/tickets/:ticketId/complete     - Complete order
```

### Payment Endpoints

```
GET    /api/payments/pending                  - Get pending payments (Finance)
POST   /api/payments                          - Create payment
POST   /api/payments/:paymentId/approve       - Approve payment (Finance)
POST   /api/payments/:paymentId/reject        - Reject payment (Finance)
GET    /api/payments/analytics/total-asset    - Get total asset
```

### Feedback Endpoints

```
POST   /api/feedback                  - Submit feedback
GET    /api/feedback                  - Get feedback (Admin)
GET    /api/feedback/analytics/summary - Get feedback analytics
```

### User Endpoints

```
GET    /api/users                    - Get all users (Admin)
GET    /api/users/:userId            - Get user (Admin)
POST   /api/users                    - Create user (Admin)
PUT    /api/users/:userId            - Update user (Admin)
DELETE /api/users/:userId            - Delete user (Admin)
```

### Notification Endpoints

```
GET    /api/notifications                    - Get notifications
POST   /api/notifications/:notificationId/read - Mark as read
POST   /api/notifications/mark-all-read     - Mark all as read
DELETE /api/notifications/:notificationId   - Delete notification
```

### Admin Endpoints

```
GET    /api/admin/dashboard/overview   - Get dashboard overview
GET    /api/admin/orders/analytics     - Get order analytics
GET    /api/admin/reports/financial    - Get financial reports
```

### Audit Endpoints

```
GET    /api/audit                  - Get audit logs (Admin)
GET    /api/audit/entity/:entityId - Get entity audit trail (Admin)
```

## Database Schema

Key tables:
- `users` - User accounts
- `roles` - User roles
- `restaurants` - Restaurant entities
- `branches` - Restaurant branches
- `tables` - Restaurant tables
- `qr_codes` - QR codes for tables
- `menu_categories` - Menu categories
- `menu_items` - Menu items
- `menu_variants` - Item variants
- `menu_add_ons` - Add-ons/extras
- `orders` - Customer orders
- `order_items` - Items in orders
- `kitchen_tickets` - Kitchen order tracking
- `payments` - Payment records
- `waiter_requests` - Waiter assistance requests
- `robot_requests` - Robot service requests
- `notifications` - Real-time notifications
- `feedback` - Customer feedback
- `audit_logs` - System audit trail

## Security Features

- JWT-based authentication with refresh tokens
- Password hashing with bcrypt
- Role-based access control (RBAC)
- Rate limiting on API endpoints
- CORS protection
- SQL injection prevention (parameterized queries)
- Input validation with Zod schemas
- Audit logging of critical actions
- Protected routes requiring authentication

## Real-time Features

The system uses Socket.io for real-time updates:

**Client-side events to emit:**
```
join_restaurant    - Join restaurant room
join_table        - Join table room
join_kitchen      - Join kitchen room
```

**Server-side events to listen:**
```
new_order         - New order created
order_ready       - Order ready for serving
payment_approved  - Payment approved
new_feedback      - Feedback received
```

## Troubleshooting

### Database Connection Error
```bash
# Check PostgreSQL is running
psql --version

# Create database if not exists
createdb restaurant_db
```

### Port Already in Use
```bash
# Change PORT in .env file or kill process using port
# Linux/Mac: lsof -i :3001
# Windows: netstat -ano | findstr :3001
```

### Missing Environment Variables
```bash
# Copy example files and fill in values
cp packages/backend/.env.example packages/backend/.env
cp packages/frontend/.env.example packages/frontend/.env
```

## Performance Optimization

- Database indexes on frequently queried columns
- Connection pooling for database
- Lazy loading of components
- Image optimization with Sharp
- API response caching
- Paginated list views

## Testing

```bash
# Run backend tests
npm run test -w backend

# Run frontend tests
npm run test -w frontend
```

## Deployment

### Production Build

```bash
npm run build
```

### Docker Deployment

Dockerfile coming soon...

### Environment Checklist

- [ ] Set strong JWT secrets
- [ ] Configure CORS for production domain
- [ ] Setup SSL/TLS certificates
- [ ] Configure database backups
- [ ] Setup email/SMS notifications
- [ ] Configure logging/monitoring
- [ ] Set up CI/CD pipeline

## Support & Documentation

For detailed feature documentation, see:
- `docs/` directory for comprehensive guides
- API documentation at `/api/docs` (when deployed)
- Inline code comments for implementation details

## License

Proprietary - Restaurant Management System
