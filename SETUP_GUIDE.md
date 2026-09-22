# Restaurant Management System - Setup Guide

## How to Run the Application

### 1. Start the Mock API Server
```bash
node mock-server.js
```
The server runs on `http://localhost:3001`

### 2. Start the Frontend Dev Server
```bash
npm run dev --workspace=packages/frontend
```
The frontend runs on `http://localhost:5173`

## Login Credentials

The system comes with pre-configured test accounts. **Use these exact credentials** (case-sensitive):

### Administrator Account
- **Username:** `admin`
- **Password:** `admin`
- **Role:** Admin
- **Access:** Full admin panel, dashboard, user management
- ✅ **Status:** Configured and working

### Waiter Accounts
**Waiter 1:**
- **Username:** `waiter1`
- **Password:** `waiter1`
- **Role:** Waiter
- **Access:** Waiter dashboard, table calls, order management
- ✅ **Status:** Configured and working

**Waiter 2:**
- **Username:** `waiter2`
- **Password:** `waiter2`
- **Role:** Waiter
- **Access:** Waiter dashboard, table calls, order management
- ✅ **Status:** Configured and working

### ⚠️ Important
- Do NOT modify the passwords in the seed data
- Use the credentials exactly as shown (no extra spaces, no special characters)
- If you see a 401 (Unauthorized) error, verify you're entering the password correctly

## Complete Table Call Workflow

1. **Login as Admin or Waiter**
   - Enter username and password from above
   - Click "Login"

2. **Navigate to Tables** (Admin/Waiter view)
   - Click "🪑 Tables" in the sidebar

3. **Create a Table** (if needed)
   - Click "+ Add Table" button
   - Enter a table number (e.g., "1", "2", etc.)
   - Click "Create"

4. **Table Calls Waiter**
   - Click "📞 Call" button on any available table
   - Confirmation notification appears

5. **Waiter Accepts Call**
   - Navigate to "👨‍💼 Waiter" section
   - Click "Accept" on the incoming call
   - Redirected to Menu page automatically

6. **Complete Order**
   - On the Menu page, select items or finish taking the order
   - Click "✓ Order Complete" button in the Waiter section
   - Table status resets to "Available" for new calls

## Features

### Tables Section
- Create and manage tables
- View table status (Available, Occupied, Call Pending, Call Accepted)
- Make calls to waiters
- Download QR codes for tables
- Share table links

### Waiter Dashboard
- View incoming table calls (📞 Incoming section)
- Accept calls and navigate to menu
- View active orders (✓ Active section)
- Complete orders to reset tables

### Admin Panel
- View KPI cards (revenue, orders, tables, staff)
- Manage staff

## Troubleshooting

### "401 Unauthorized" or "Invalid username or password" on Login

**This is usually caused by cached credentials in your browser.**

**Quick Fix:**
1. Press **F12** to open Browser DevTools
2. Go to **Console** tab
3. Paste and run: `localStorage.clear()`
4. Press **Ctrl + F5** (hard refresh) to reload the page
5. Try login again with: `admin` / `admin`

**If still not working:**
1. See `DEBUG_LOGIN.md` for detailed troubleshooting
2. Run the test script: `powershell TEST_LOGIN.ps1`
3. Check that mock server shows your login attempts (it logs them)

### No tables showing
- Create at least one table first using "+ Add Table"
- Tables are stored in localStorage

### Waiter doesn't see calls
- Ensure the waiter is logged in with a waiter account
- Check that a table has made a call (should appear in "Incoming Calls")

### Tables can't make calls
- Ensure tables are in "Available" or "Occupied" status
- Check browser console for errors
- Verify mock server is running

## Database Reset

To reset all data (tables, calls, users):
1. Stop the development servers
2. Clear browser localStorage: Open DevTools (F12) → Console → `localStorage.clear()`
3. Restart both servers

## API Endpoints

### Tables
- `GET /api/tables` - Get all tables
- `POST /api/tables` - Create table
- `PUT /api/tables/:id` - Update table
- `DELETE /api/tables/:id` - Delete table

### Waiter Calls
- `GET /api/waiter-calls` - Get all calls
- `POST /api/waiter-calls` - Create call
- `PUT /api/waiter-calls/:id` - Update call

### Users
- `GET /api/users` - Get all users (requires auth)
- `POST /api/users` - Create user (requires auth)
- `PUT /api/users/:id` - Update user (requires auth)

### Authentication
- `POST /api/auth/login` - Login with username/password
- `GET /api/auth/me` - Get current user

