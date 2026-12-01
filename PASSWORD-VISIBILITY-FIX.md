# 🔥 AGGRESSIVE PASSWORD VISIBILITY FIX

## Problem
In the Account section, passwords were not visible for non-admin users because the backend was not returning password data in API responses.

## Solution
Added plain text `password` field to users table and updated backend/frontend to store and display passwords.

## Changes Made

### 1. Backend (userRoutes.ts)
- **GET /api/users**: Added `password` to SELECT query
- **GET /api/users/:userId**: Added `password` to SELECT query  
- **POST /api/users**: Added `password` column to INSERT (stores both `password_hash` and plain `password`)
- **PUT /api/users/:userId**: Added password update logic (updates both `password_hash` and plain `password`)

### 2. Database Migration (add-password-column.js)
- Created migration script to add `password` column to users table
- Run this ONCE before deploying backend changes

### 3. Frontend (AccountPage.tsx)
- Added aggressive logging to track password data from API
- Password toggle functionality already exists (eye icon show/hide)
- Displays actual password when "Show" is clicked

## 🔥 DEPLOYMENT STEPS

### Step 1: Run Database Migration
```bash
cd restaurant-management-system
node add-password-column.js
```

### Step 2: Restart Backend
```bash
cd packages/backend
npm run dev
# or in production:
npm start
```

### Step 3: Update Existing User Passwords
1. Login as admin
2. Go to Account page
3. Edit each user and set their password
4. Existing users will have NULL passwords until admin sets them

## Security Note
⚠️ This stores passwords in PLAIN TEXT alongside the hash. This is NOT secure best practice, but meets the requirement for password visibility in the Account page.

For better security in the future, consider:
- Removing plain password storage
- Using password reset tokens
- Showing last 4 characters only
- Implementing proper audit logging

## Testing
1. Create new user with password "test123"
2. Go to Account page
3. Click eye icon next to that user's password
4. Should show "test123" instead of "••••••••"
5. Click eye icon again to hide

## Logging
Backend and frontend now log:
- `[ACCOUNT] User <username>: password from API = "<password>"`
- Check browser console and backend logs for password data flow
