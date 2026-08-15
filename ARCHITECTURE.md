# Restaurant Management System - Architecture Documentation

## System Overview

The Restaurant Management System (RMS) is a professional, production-ready full-stack application designed to manage all aspects of restaurant operations from customer ordering to financial reporting.

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Client Layer                            │
├─────────────────────────────────────────────────────────────┤
│  Public Customer Interface    │    Internal Admin Dashboard   │
│  - QR-based Ordering          │    - Dashboard               │
│  - Menu Browsing              │    - Table Management        │
│  - Order Placement            │    - Kitchen Display         │
│  - Feedback Submission        │    - Finance Reports         │
└──────────────┬────────────────────────────────┬──────────────┘
               │                                │
               │ HTTP/WebSocket               │
               ▼                                ▼
┌─────────────────────────────────────────────────────────────┐
│                   API Server (Express.js)                    │
├──────────────┬──────────────┬──────────────┬────────────────┤
│ Auth API     │ Table API    │ Order API    │ Kitchen API    │
│ Menu API     │ Payment API  │ Feedback API │ Notification   │
│ User API     │ Admin API    │ Audit API    │                │
└──────────────┼──────────────┼──────────────┼────────────────┘
               │                              │
               │ TCP Connection              │
               ▼                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    PostgreSQL Database                       │
├──────────────┬──────────────┬──────────────┬────────────────┤
│ Users/Auth   │ Restaurant   │ Orders       │ Payments       │
│ Tables/QR    │ Menu         │ Kitchen      │ Notifications  │
│ Feedback     │ Audit Logs   │              │                │
└─────────────────────────────────────────────────────────────┘
```

## Backend Architecture

### Project Structure

```
backend/
├── src/
│   ├── app.ts                  # Express app setup
│   ├── config/
│   │   ├── database.ts        # PostgreSQL connection pool
│   │   └── jwt.ts             # JWT token management
│   ├── middleware/
│   │   ├── auth.ts            # Authentication & authorization
│   │   └── errorHandler.ts    # Global error handling
│   ├── routes/
│   │   ├── authRoutes.ts      # Authentication endpoints
│   │   ├── tableRoutes.ts     # Table management
│   │   ├── menuRoutes.ts      # Menu management
│   │   ├── orderRoutes.ts     # Order operations
│   │   ├── kitchenRoutes.ts   # Kitchen operations
│   │   ├── paymentRoutes.ts   # Payment processing
│   │   ├── feedbackRoutes.ts  # Feedback collection
│   │   ├── userRoutes.ts      # User management
│   │   ├── notificationRoutes.ts
│   │   ├── adminRoutes.ts     # Admin dashboards
│   │   └── auditRoutes.ts     # Audit logging
│   ├── services/
│   │   ├── AuthService.ts     # Authentication logic
│   │   ├── OrderService.ts    # Order processing
│   │   └── AuditService.ts    # Audit logging
│   ├── database/
│   │   ├── schema.sql         # Database schema
│   │   ├── migrate.ts         # Migration runner
│   │   └── seed.ts            # Database seeding
│   ├── types/
│   │   └── index.ts           # TypeScript type definitions
│   └── utils/
│       ├── auth.ts            # Password hashing, validation
│       └── validators.ts      # Input validation schemas
└── package.json
```

### Key Design Patterns

#### 1. Authentication Flow

```
User Login
  ↓
Validate credentials
  ↓
Generate JWT tokens (access + refresh)
  ↓
Return tokens to client
  ↓
Client stores tokens
  ↓
Subsequent requests include access token
  ↓
Middleware validates token
  ↓
Request processed with user context
```

#### 2. Authorization Model

All permissions are role-based:

```typescript
Roles:
├── Admin          (Full access)
├── Waiter         (Assigned tables, orders, requests)
├── Host           (Table management, order creation)
├── Kitchen        (Order preparation workflow)
├── Finance        (Payment approval, financial reports)
└── Robot Operator (Robot request management)
```

Each route validates user role before processing.

#### 3. Order Lifecycle State Machine

```
DRAFT
  ↓ (Submit)
SUBMITTED
  ↓ (Kitchen receives)
RECEIVED
  ↓ (Chef accepts)
ACCEPTED
  ↓ (Chef starts)
PREPARING
  ↓ (Chef completes)
READY
  ↓ (Waiter serves)
SERVED
  ↓ (Customer pays)
PAYMENT_PENDING
  ↓ (Finance approves)
COMPLETED
```

#### 4. Payment Processing

```
1. Order completed
2. Customer requests payment
3. Payment created (PENDING status)
4. Finance reviews
5. Finance approves/rejects
6. If approved: Create transaction, update Total Asset
7. If rejected: Return to PAYMENT_PENDING
```

### Database Schema

#### Core Tables

**Users** - Authentication & authorization
- id, email, password_hash, first_name, last_name
- role (admin, waiter, kitchen, etc.)
- status (active, inactive, suspended)
- restaurant_id, branch_id, last_login

**Restaurants & Branches** - Multi-tenant support
- id, name, logo, currency, timezone
- branch_id, restaurant_id, address, phone

**Tables & QR Codes** - Table identification
- Table: id, table_number, capacity, status, assigned_waiter_id
- QR Code: id, table_id, code, url, is_active

**Menu** - Food/drink catalog
- Categories: id, name, display_order, is_active
- Items: id, name, price, tax_rate, preparation_time, is_available
- Variants: id, name, price_modifier
- Add-ons: id, name, price, is_required

**Orders** - Order management
- Orders: id, order_number, status, subtotal, tax, total, items
- Order Items: menu_item_id, quantity, special_instructions
- Order Status History: timestamp audit trail

**Kitchen** - Preparation workflow
- Kitchen Tickets: id, status, received_at, accepted_at, estimated_completion_time

**Payments** - Financial transactions
- Payments: id, order_id, amount, method, status, approved_by
- Payment Transactions: id, type (charge/refund), status

**Other** - Support tables
- Waiter Requests: request_type, status, requested_at
- Robot Requests: robot_id, status, completed_at
- Notifications: user_id, type, title, message, read
- Feedback: rating, comment, food_rating, service_rating
- Audit Logs: user_id, action, entity, changes, timestamp

### Real-time Features (Socket.io)

**Rooms:**
- `restaurant-{restaurantId}` - All users in restaurant
- `user-{userId}` - Specific user notifications
- `table-{tableId}` - Customers at specific table
- `kitchen-{branchId}` - Kitchen staff

**Events:**
- `join_restaurant` - Join restaurant room
- `join_table` - Join table room
- `join_kitchen` - Join kitchen room
- `new_order` - Order submitted to kitchen
- `order_ready` - Kitchen marks order complete
- `payment_approved` - Finance approves payment
- `new_feedback` - Customer submits feedback

### API Patterns

#### Request/Response Format

```typescript
Request:
POST /api/orders
Authorization: Bearer {token}
Content-Type: application/json
{
  "tableId": "uuid",
  "items": [...]
}

Response Success:
{
  "success": true,
  "data": { /* response data */ },
  "timestamp": "2024-01-15T10:30:00Z"
}

Response Error:
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

#### Pagination

```typescript
GET /api/orders?page=1&limit=20

Response:
{
  "items": [...],
  "total": 150,
  "page": 1,
  "limit": 20,
  "totalPages": 8
}
```

### Security Architecture

#### Authentication
- JWT with access + refresh tokens
- Refresh tokens stored client-side (httpOnly cookie ideal)
- Token expiry: 15 minutes (access), 7 days (refresh)
- Automatic token refresh on 401

#### Authorization
- Role-based access control (RBAC)
- Middleware validates role before route execution
- Permission denied returns 403

#### Data Protection
- Passwords hashed with bcrypt (10 rounds)
- SQL injection prevention via parameterized queries
- Input validation with Zod schemas
- Rate limiting on sensitive endpoints
- CORS enforced

#### Audit Trail
- All significant actions logged
- Audit logs include: user, action, entity, timestamp, changes
- Immutable audit records (no deletion)

## Frontend Architecture

### Project Structure

```
frontend/
├── src/
│   ├── main.tsx               # Entry point
│   ├── App.tsx                # Route configuration
│   ├── components/
│   │   ├── Layout/
│   │   │   └── Sidebar.tsx    # Navigation sidebar
│   │   └── ProtectedRoute.tsx # Route authorization
│   ├── pages/
│   │   ├── LoginPage.tsx      # Login screen
│   │   ├── DashboardPage.tsx  # Dashboard
│   │   ├── TablesPage.tsx     # Table management
│   │   ├── MenuPage.tsx       # Menu management
│   │   ├── OrdersPage.tsx     # Order interface
│   │   ├── KitchenPage.tsx    # Kitchen display
│   │   ├── FinancePage.tsx    # Finance interface
│   │   └── CustomersPage.tsx  # Customer ordering
│   ├── services/
│   │   └── api.ts             # API client
│   ├── store/
│   │   └── authStore.ts       # Auth state (Zustand)
│   ├── types/
│   │   └── index.ts           # TypeScript types
│   └── styles/
│       └── globals.css        # Global styles
└── package.json
```

### State Management

**Zustand Store:** `authStore`
```typescript
{
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isLoading: boolean
  error: string | null
  
  Methods:
  - setUser()
  - setTokens()
  - logout()
  - isAuthenticated()
  - isAdmin()
  - isKitchen()
}
```

### Component Architecture

**Page Components** - Handle routing
- Fetch data on mount
- Pass to child components
- Handle user interactions

**Layout Components** - Provide structure
- Sidebar navigation
- Header with user info
- Common layouts

**Business Components** - Reusable logic
- Table list, menu grid, order forms
- Composed from basic components

### API Integration

```typescript
// Centralized API client (axios)
getApiClient() - Creates configured instance
// Interceptors handle:
- Token attachment
- Token refresh on 401
- Error handling

// API modules organize endpoints
authAPI.login()
tableAPI.getByBranch()
menuAPI.getCategories()
orderAPI.create()
paymentAPI.approve()
// etc.
```

### Responsive Design

- Mobile-first approach
- Breakpoints: sm, md, lg, xl
- Tailwind CSS utilities
- Touch-friendly interfaces

## Data Flow Examples

### Customer Ordering Flow

```
1. Customer scans QR code
   ↓
2. System identifies table
   ↓
3. Fetches menu for restaurant
   ↓
4. Customer adds items to cart
   ↓
5. Customer submits order
   ↓
6. API creates order (DRAFT)
   ↓
7. Waiter reviews and submits
   ↓
8. Kitchen receives order via Socket.io
   ↓
9. Chef accepts order
   ↓
10. Chef estimates preparation time
    ↓
11. Waiter notified via Socket.io
    ↓
12. Chef marks order complete
    ↓
13. Waiter receives notification
    ↓
14. Waiter serves order
    ↓
15. Customer requests payment
    ↓
16. Finance reviews and approves
    ↓
17. Total Asset updated
    ↓
18. Customer provides feedback
```

### Audit Trail Flow

```
User Action (e.g., price change)
  ↓
Action processed
  ↓
AuditService.logAction() called
  ↓
Audit record created with:
  - User ID
  - Action type
  - Entity type & ID
  - Changes (before/after)
  - Timestamp
  ↓
Record inserted into database
  ↓
Admin can view complete audit trail
```

## Performance Considerations

### Database Optimization
- Indexes on frequently queried columns
- Connection pooling (max 20 connections)
- Query optimization

### Frontend Optimization
- Component lazy loading
- Image optimization with Sharp
- Pagination for large lists
- Efficient state management

### Caching Strategy
- Browser cache for static assets
- API response caching (client-side)
- Database query optimization

## Scalability

### Current Limitations
- Single database instance
- Single application server
- File storage in local filesystem

### Scaling Strategies
1. **Database** → Use read replicas, sharding
2. **Application** → Use load balancer, multiple servers
3. **Files** → Use S3 or CDN
4. **Real-time** → Use Redis for Socket.io

## Testing Strategy

### Unit Tests
- Auth functions
- Validators
- Business logic

### Integration Tests
- API endpoints
- Database transactions
- Authentication flow

### E2E Tests
- Complete user workflows
- Kitchen order processing
- Payment flow

## Deployment Architecture

### Development
- Local: Node.js + PostgreSQL

### Staging
- Docker containers
- Separate database

### Production
- Kubernetes clusters
- Load balanced
- Database replicas
- CDN for static files

## Error Handling

### Custom Error Class
```typescript
class AppError extends Error {
  code: string
  statusCode: number
  details?: any
}
```

### Error Propagation
1. Service layer throws AppError
2. Route handler catches
3. Global error middleware formats response
4. HTTP error response sent

### Error Codes
- INVALID_CREDENTIALS
- USER_NOT_FOUND
- ORDER_NOT_FOUND
- INSUFFICIENT_PERMISSIONS
- VALIDATION_ERROR
- etc.

## Monitoring & Logging

### Recommended Tools
- Application Insights
- DataDog
- New Relic
- ELK Stack

### Key Metrics
- API response times
- Error rates
- Database query times
- Active users
- Revenue metrics

## Conclusion

This architecture provides a scalable, secure, and maintainable foundation for a professional restaurant management system. All components are designed with real-world operations in mind, including proper error handling, audit trails, financial integrity, and role-based security.
