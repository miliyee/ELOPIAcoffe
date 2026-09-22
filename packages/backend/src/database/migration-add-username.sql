-- Migration: Add username column and make it primary for authentication
-- This migration adds username support while keeping email for backward compatibility

-- Step 1: Add username column (nullable initially)
ALTER TABLE users ADD COLUMN username VARCHAR(100) UNIQUE;

-- Step 2: Generate usernames from email for existing users (use first part of email before @)
UPDATE users SET username = LOWER(SUBSTRING(email, 1, POSITION('@' IN email) - 1))
WHERE username IS NULL AND email IS NOT NULL;

-- Step 3: Handle duplicates by appending random suffix if needed
UPDATE users u SET username = username || '_' || SUBSTRING(MD5(u.id::text), 1, 4)
WHERE (SELECT COUNT(*) FROM users u2 WHERE u2.username = u.username AND u2.id != u.id) > 0;

-- Step 4: Make username NOT NULL
ALTER TABLE users ALTER COLUMN username SET NOT NULL;

-- Step 5: Create index on username
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);

-- Migration complete: Users can now login with username
