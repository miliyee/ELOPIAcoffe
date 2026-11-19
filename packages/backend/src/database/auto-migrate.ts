import { query } from '../config/database';
import fs from 'fs';
import path from 'path';

/**
 * Auto-migration runner - safely adds missing columns and tables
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
    
    // Check if attendance table exists
    const checkAttendanceTable = await query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_name='attendance'
    `);
    
    if (checkAttendanceTable.rows.length === 0) {
      console.log('   ⚙️  Creating attendance table and settings...');
      
      // Read and execute the attendance migration SQL file
      const migrationPath = path.join(__dirname, 'migration-add-attendance.sql');
      
      if (fs.existsSync(migrationPath)) {
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
        await query(migrationSQL);
        console.log('   ✅ Created attendance table and settings from migration file');
      } else {
        console.log('   ⚠️  Migration file not found, creating attendance table manually...');
        
        // Fallback: create attendance table manually
        await query(`
          DO $$ BEGIN
              CREATE TYPE attendance_status AS ENUM ('present', 'late', 'absent');
          EXCEPTION
              WHEN duplicate_object THEN null;
          END $$;
        `);
        
        await query(`
          CREATE TABLE IF NOT EXISTS attendance (
              id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
              employee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
              employee_name VARCHAR(255) NOT NULL,
              date DATE NOT NULL,
              check_in TIMESTAMP,
              check_out TIMESTAMP,
              status attendance_status NOT NULL DEFAULT 'absent',
              work_hours DECIMAL(5, 2) NOT NULL DEFAULT 0,
              overtime_hours DECIMAL(5, 2) NOT NULL DEFAULT 0,
              notes TEXT,
              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
              updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
              UNIQUE(employee_id, date)
          );
        `);
        
        await query(`
          CREATE INDEX IF NOT EXISTS idx_attendance_employee_id ON attendance(employee_id);
          CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
          CREATE INDEX IF NOT EXISTS idx_attendance_status ON attendance(status);
          CREATE INDEX IF NOT EXISTS idx_attendance_created_at ON attendance(created_at);
        `);
        
        await query(`
          CREATE TABLE IF NOT EXISTS settings (
              id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
              key VARCHAR(255) NOT NULL UNIQUE,
              value TEXT NOT NULL,
              category VARCHAR(100) NOT NULL DEFAULT 'general',
              data_type VARCHAR(50) NOT NULL DEFAULT 'string',
              is_public BOOLEAN NOT NULL DEFAULT false,
              description TEXT,
              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
              updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          );
        `);
        
        await query(`
          CREATE INDEX IF NOT EXISTS idx_settings_key ON settings(key);
          CREATE INDEX IF NOT EXISTS idx_settings_category ON settings(category);
        `);
        
        await query(`
          INSERT INTO settings (key, value, category, data_type, description) 
          VALUES 
              ('attendance.entranceTime', '08:00', 'attendance', 'string', 'Expected entrance time (HH:MM format)'),
              ('attendance.exitTime', '17:00', 'attendance', 'string', 'Expected exit time (HH:MM format)'),
              ('attendance.lateThreshold', '15', 'attendance', 'number', 'Late threshold in minutes')
          ON CONFLICT (key) DO NOTHING;
        `);
        
        console.log('   ✅ Created attendance table and settings manually');
      }
    } else {
      console.log('   ✓ attendance table already exists');
    }
    
    console.log('✅ Auto-migrations complete');
    
  } catch (error) {
    console.error('❌ Auto-migration failed:', error);
    // Don't throw - let server start anyway
  }
}
