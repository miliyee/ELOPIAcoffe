# Creating Real User Accounts

## Overview

Since all fake/demo users have been removed from the system, you now need to create real user accounts through the admin interface or API.

---

## Method 1: Using the Admin API (Backend)

### Prerequisites
- Backend is running on `http://localhost:3001`
- You have admin privileges
- You have an admin authentication token

### Create an Admin Account First

**Option A: Via Database (PostgreSQL)**

```sql
-- Hash the password first using bcrypt
-- Password: YourSecurePassword123!@

INSERT INTO users (
  id, 
  username, 
  password_hash, 
  first_name, 
  last_name, 
  role, 
  status, 
  restaurant_id, 
  branch_id
) VALUES (
  'admin-user-001',
  'admin',
  '$2b$10$...bcrypt_hash_here...',
  'Admin',
  'User',
  'admin',
  'active',
  'rest-001',
  'branch-001'
);
```

### Create Waiter Accounts via API

Once you have an admin account:

```bash
curl -X POST http://localhost:3001/api/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d {
    "username": "john_waiter",
    "firstName": "John",
    "lastName": "Doe",
    "role": "waiter",
    "branchId": "branch-001",
    "password": "JohnSecure123!@"
  }
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "user-123",
    "username": "john_waiter",
    "first_name": "John",
    "last_name": "Doe",
    "role": "waiter",
    "status": "active",
    "branch_id": "branch-001"
  },
  "timestamp": "2026-08-24T..."
}
```

---

## Method 2: Using the Login Page (UI)

### Step 1: Create Admin Account (First Time)

1. Use any method below to create the first admin account with the API or database
2. This becomes your bootstrap admin

### Step 2: Login to System

1. Go to `http://localhost:5173`
2. Click "Login"
3. Enter your admin credentials
4. You'll see the admin dashboard

### Step 3: Create Waiter Accounts

**Currently:** The UI doesn't have a user management interface

**Solution:** Use the API endpoint above or add a user management page to the admin panel

---

## Complete Setup Example

### 1. Create Admin via SQL (Bootstrap)

```sql
-- Password: Admin@123!@
INSERT INTO users VALUES (
  'admin-001',
  'admin',
  '$2b$10$ZU6.X7z5pK8m9Q2nJ3xL4e.4l8Y5F6H7A8P9L0U1V2W3X4Y5Z6A7B8C',
  'Admin',
  'User',
  'admin',
  'active',
  'rest-001',
  'branch-001',
  NOW(),
  NOW()
);
```

### 2. Login with Admin Account

```
Username: admin
Password: Admin@123!@
```

### 3. Create Waiters via API

Create multiple waiters:

```bash
# Waiter 1
curl -X POST http://localhost:3001/api/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -d '{"username":"waiter1","firstName":"Ahmed","lastName":"Hassan","role":"waiter","branchId":"branch-001","password":"Ahmed@123!@"}'

# Waiter 2
curl -X POST http://localhost:3001/api/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -d '{"username":"waiter2","firstName":"Maria","lastName":"Garcia","role":"waiter","branchId":"branch-001","password":"Maria@123!@"}'

# Kitchen Staff
curl -X POST http://localhost:3001/api/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -d '{"username":"kitchen1","firstName":"Chef","lastName":"Kitchen","role":"kitchen","branchId":"branch-001","password":"Kitchen@123!@"}'

# Finance User
curl -X POST http://localhost:3001/api/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -d '{"username":"finance1","firstName":"Finance","lastName":"Manager","role":"finance","branchId":"branch-001","password":"Finance@123!@"}'
```

---

## API Endpoints for User Management

### Get All Users
```bash
GET /api/users?role=waiter
Authorization: Bearer ADMIN_TOKEN
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "user-123",
      "username": "john_waiter",
      "first_name": "John",
      "last_name": "Doe",
      "role": "waiter",
      "status": "active"
    }
  ]
}
```

### Get Specific User
```bash
GET /api/users/{userId}
Authorization: Bearer ADMIN_TOKEN
```

### Create User
```bash
POST /api/users
Authorization: Bearer ADMIN_TOKEN
Content-Type: application/json

{
  "username": "new_waiter",
  "firstName": "First",
  "lastName": "Last",
  "role": "waiter",
  "branchId": "branch-001",
  "password": "SecurePassword123!@"
}
```

### Update User
```bash
PUT /api/users/{userId}
Authorization: Bearer ADMIN_TOKEN
Content-Type: application/json

{
  "firstName": "Updated",
  "lastName": "Name",
  "role": "waiter",
  "status": "active"
}
```

### Delete User (Soft Delete)
```bash
DELETE /api/users/{userId}
Authorization: Bearer ADMIN_TOKEN
```

---

## User Roles

### Available Roles:
- `admin` - Full system access
- `waiter` - Waiter/host operations
- `kitchen` - Kitchen order management
- `finance` - Financial operations and payment
- `host` - Host duties (if separate from waiter)

---

## Password Requirements

Passwords should follow this pattern:
- **Minimum 8 characters**
- **At least 1 uppercase letter**
- **At least 1 lowercase letter**
- **At least 1 number**
- **At least 1 special character** (!@#$%^&*)

**Example:** `SecurePass123!@`

---

## Viewing Waiters in Tables Page

Once you create waiter accounts:

1. Go to **Tables** section in the admin dashboard
2. Scroll down to **Waiters** section
3. You'll see all created waiter accounts
4. Click on a waiter to assign tables

---

## Testing the System

### Step 1: Create Test Accounts

```bash
# Admin (for creating users)
Username: admin
Password: Admin@123!@
Role: admin

# Waiters (for serving)
Username: waiter1
Password: Waiter@123!@
Role: waiter

Username: waiter2
Password: Waiter@123!@
Role: waiter

# Kitchen (for orders)
Username: kitchen1
Password: Kitchen@123!@
Role: kitchen

# Finance (for payments)
Username: finance1
Password: Finance@123!@
Role: finance
```

### Step 2: Login as Each Role

1. **As Admin**: Create tables, manage users, view all features
2. **As Waiter**: See assigned tables, accept calls, access menu
3. **As Kitchen**: View and prepare orders
4. **As Finance**: Process payments, view cashier

### Step 3: Assign Tables to Waiters

1. Login as admin
2. Go to Tables → Waiters section
3. Click on a waiter
4. Assign tables by clicking table numbers
5. Save assignments

---

## Troubleshooting

### Issue: "No waiters available" message in Tables page

**Cause:** No waiter accounts created yet

**Solution:** 
1. Create waiter accounts using API (see examples above)
2. Wait 2-3 seconds for the page to load
3. Refresh the page if needed

### Issue: Can't login with created credentials

**Cause:** Incorrect username/password or token issue

**Solution:**
1. Verify username matches exactly
2. Check password is correct
3. Ensure mock server is running on port 3001
4. Check browser console (F12) for network errors

### Issue: "Invalid authentication token"

**Cause:** Token expired or not set correctly

**Solution:**
1. Login again to get new token
2. Ensure `Authorization: Bearer TOKEN` format in API calls
3. Check token is properly stored in localStorage

---

## Next Steps

### To Add User Management UI:
1. Create admin panel page for user management
2. Add create/edit/delete user forms
3. Add user listing with filters
4. Add password reset functionality

### For Production:
1. Set up proper user authentication system
2. Implement password hashing (bcrypt)
3. Add two-factor authentication (2FA)
4. Enable LDAP/SSO integration if needed
5. Set up user audit logging
6. Implement proper session management

---

## Security Best Practices

✅ **DO:**
- Use strong, unique passwords for each user
- Change default passwords immediately
- Keep user credentials in `.env.local` (gitignored)
- Use HTTPS in production
- Implement proper access control
- Log all user actions

❌ **DON'T:**
- Share passwords between users
- Store passwords in plain text
- Commit credentials to version control
- Use same password for multiple accounts
- Leave default credentials active
- Expose authentication tokens in logs

---

## Questions?

For more information about the user system:
- See `packages/backend/src/routes/userRoutes.ts` for endpoint implementation
- See `packages/backend/src/services/AuthService.ts` for authentication logic
- See `packages/backend/src/types/index.ts` for user types and roles
