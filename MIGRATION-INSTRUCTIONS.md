# Database Migration: Add assigned_kitchen Column

## Problem
The frontend sends `assignedKitchen` when creating kitchen role users, but the PostgreSQL database doesn't have this column yet, causing the field to be ignored.

## Solution
Run this SQL migration on the production PostgreSQL database (Render):

```sql
-- Add assigned_kitchen column to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS assigned_kitchen VARCHAR(20);

-- Add check constraint
ALTER TABLE users 
ADD CONSTRAINT check_assigned_kitchen 
CHECK (assigned_kitchen IS NULL OR assigned_kitchen IN ('kitchen1', 'kitchen2'));

-- Create index
CREATE INDEX IF NOT EXISTS idx_users_assigned_kitchen ON users(assigned_kitchen);
```

## How to Run on Render

1. Go to your Render dashboard: https://dashboard.render.com
2. Navigate to your PostgreSQL database
3. Click "Connect" and copy the external database URL
4. Use a PostgreSQL client (like pgAdmin, DBeaver, or psql CLI) to connect
5. Run the SQL migration above

### Using psql (if available):
```bash
psql YOUR_DATABASE_URL_FROM_RENDER
# Then paste the SQL migration
```

### Or use Render Shell (if your backend service has access):
```bash
# In Render dashboard, open shell for your backend service
node -e "
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
pool.query(\`
ALTER TABLE users ADD COLUMN IF NOT EXISTS assigned_kitchen VARCHAR(20);
ALTER TABLE users ADD CONSTRAINT check_assigned_kitchen CHECK (assigned_kitchen IS NULL OR assigned_kitchen IN ('kitchen1', 'kitchen2'));
CREATE INDEX IF NOT EXISTS idx_users_assigned_kitchen ON users(assigned_kitchen);
\`).then(() => { console.log('✅ Migration complete'); pool.end(); }).catch(err => { console.error('❌ Error:', err); pool.end(); });
"
```

## After Migration
Once the migration is complete, the kitchen account creation will work properly and save the assigned_kitchen value ('kitchen1' or 'kitchen2') to the database.

## Files Updated
- `packages/backend/src/routes/userRoutes.ts` - Now handles assignedKitchen in CREATE and UPDATE
- `packages/backend/src/database/schema.sql` - Updated schema with assigned_kitchen column
- `packages/backend/src/database/migration-add-assigned-kitchen.sql` - Migration SQL file
