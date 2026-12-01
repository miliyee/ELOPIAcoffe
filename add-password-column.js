// 🔥 AGGRESSIVE FIX: Add password column to users table for Account page visibility
// Run this script once to add the password column

const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/restaurant_db'
});

async function addPasswordColumn() {
  try {
    console.log('🔥 [MIGRATION] Adding password column to users table...');
    
    // Check if column already exists
    const checkResult = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='users' AND column_name='password'
    `);
    
    if (checkResult.rows.length > 0) {
      console.log('✅ [MIGRATION] Password column already exists!');
      await pool.end();
      return;
    }
    
    // Add password column
    await pool.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS password VARCHAR(255)
    `);
    
    console.log('✅ [MIGRATION] Password column added successfully!');
    console.log('🔥 [MIGRATION] NOTE: Existing users will have NULL passwords - admin should set them in Account page');
    
    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ [MIGRATION] Error adding password column:', error);
    await pool.end();
    process.exit(1);
  }
}

addPasswordColumn();
