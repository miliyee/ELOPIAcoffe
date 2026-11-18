-- Migration: Add assigned_kitchen column to users table
-- This column stores which kitchen (kitchen1 or kitchen2) a kitchen role user is assigned to

-- Add assigned_kitchen column (nullable for non-kitchen roles)
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS assigned_kitchen VARCHAR(20);

-- Add check constraint to ensure only valid kitchen values
ALTER TABLE users 
ADD CONSTRAINT check_assigned_kitchen 
CHECK (assigned_kitchen IS NULL OR assigned_kitchen IN ('kitchen1', 'kitchen2'));

-- Create index for filtering by assigned kitchen
CREATE INDEX IF NOT EXISTS idx_users_assigned_kitchen ON users(assigned_kitchen);

-- Update existing kitchen users to have a default (optional - can be skipped if you want to manually assign)
-- UPDATE users SET assigned_kitchen = 'kitchen1' WHERE role = 'kitchen' AND assigned_kitchen IS NULL;

COMMENT ON COLUMN users.assigned_kitchen IS 'Which kitchen this user is assigned to (kitchen1 or kitchen2) - only for kitchen role';
