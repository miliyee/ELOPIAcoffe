import { query } from '../config/database';

/**
 * Auto-migration runner - safely adds missing columns
 * Runs on server startup to ensure schema is up to date
 */
export async function runAutoMigrations() {
  console.log('🔄 Running auto-migrations...');
  
  try {
    // Check if assigned_kitchen column exists
    const checkColumn = await query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='users' AND column_name='assigned_kitchen'
    `);
    
    if (checkColumn.rows.length === 0) {
      console.log('   ⚙️  Adding assigned_kitchen column...');
      
      // Add the column
      await query(`
        ALTER TABLE users 
        ADD COLUMN assigned_kitchen VARCHAR(20)
      `);
      
      // Add constraint
      await query(`
        ALTER TABLE users 
        ADD CONSTRAINT check_assigned_kitchen 
        CHECK (assigned_kitchen IS NULL OR assigned_kitchen IN ('kitchen1', 'kitchen2'))
      `);
      
      // Add index
      await query(`
        CREATE INDEX idx_users_assigned_kitchen ON users(assigned_kitchen)
      `);
      
      console.log('   ✅ Added assigned_kitchen column with constraints and index');
    } else {
      console.log('   ✓ assigned_kitchen column already exists');
    }
    
    console.log('✅ Auto-migrations complete');
    
  } catch (error) {
    console.error('❌ Auto-migration failed:', error);
    // Don't throw - let server start anyway
  }
}
