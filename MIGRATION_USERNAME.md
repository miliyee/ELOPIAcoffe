# Username Migration Guide

## Overview
The authentication system has been updated to use `username` instead of `email` for login. This document explains how to migrate existing databases.

## Changes Made

### Backend Changes
- **authRoutes.ts**: Login now accepts `username` parameter instead of `email`
- **AuthService.ts**: Authentication logic updated to use `username`
- **Validators**: Updated to validate `username` instead of `email`
- **Database Schema**: Added `username` column to `users` table
- **Seed**: Demo accounts now use usernames: `admin`, `waiter`, `kitchen`, `finance`

### Frontend Changes
- **LoginPage.tsx**: Form now requests `username` instead of `email`
- **AccountPage.tsx**: Account creation form uses `username` field
- **api.ts**: Auth API calls updated to send `username` parameter

## Migration Steps for Existing Databases

### Option 1: Fresh Database (New Installation)
If you haven't created any users yet, simply:
1. Delete existing database tables
2. Run migrations: `npm run migrate`
3. Run seed: `npm run seed`

### Option 2: Existing Database with Users

Run the migration script to add username support to existing users:

```bash
cd packages/backend
npx tsx src/database/migrate-username.ts
```

This script will:
1. Add the `username` column to the `users` table
2. Generate usernames from existing emails (using the part before @)
3. Handle any duplicate usernames automatically
4. Ensure all usernames are unique
5. Create necessary indexes

### Manual SQL Migration

If you prefer, you can run the SQL migration directly:

```sql
-- Add username column
ALTER TABLE users ADD COLUMN username VARCHAR(100) UNIQUE;

-- Generate usernames from emails
UPDATE users SET username = LOWER(SUBSTRING(email, 1, POSITION('@' IN email) - 1))
WHERE username IS NULL AND email IS NOT NULL;

-- Handle duplicates (if needed)
UPDATE users u SET username = username || '_' || SUBSTRING(MD5(u.id::text), 1, 4)
WHERE (SELECT COUNT(*) FROM users u2 WHERE u2.username = u.username AND u2.id != u.id) > 0;

-- Make username required
ALTER TABLE users ALTER COLUMN username SET NOT NULL;

-- Create index
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
```

## Demo Credentials After Migration

| Role | Username | Password |
|------|----------|----------|
| Admin | admin | Admin123!@ |
| Waiter | waiter | Waiter123!@ |
| Kitchen | kitchen | Kitchen123!@ |
| Finance | finance | Finance123!@ |

## Testing

After migration, test the following:

1. **Login with new username**: Use `username` + `password` (e.g., `admin` / `Admin123!@`)
2. **Create new account**: Admin can create accounts with username instead of email
3. **Password reset**: All existing authentication flows should work

## Rollback

If you need to rollback, keep a backup of your database before running the migration.

## Notes

- The `email` column is still present for backward compatibility
- Users previously logged in with email can now login with the generated username
- New API endpoints expect `username` in the request body
- The system is NOT case-sensitive for usernames (they are stored lowercase)
