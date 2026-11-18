import { Pool } from 'pg';
import * as fs from 'fs';
import * as path from 'path';

// Database configuration from environment or default
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/restaurant_dev',
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined
});

async function runMigration() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Starting assigned_kitchen migration...');
    
    // Read migration SQL file
    const migrationPath = path.join(__dirname, 'migration-add-assigned-kitchen.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
    
    // Execute migration
    await client.query(migrationSQL);
    
    console.log('✅ Migration completed successfully!');
    console.log('   - Added assigned_kitchen column to users table');
    console.log('   - Added check constraint for kitchen1/kitchen2 values');
    console.log('   - Created index on assigned_kitchen column');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

runMigration().catch(console.error);
