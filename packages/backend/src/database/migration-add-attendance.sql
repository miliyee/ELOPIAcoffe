-- =====================================================
-- ATTENDANCE TRACKING SYSTEM
-- =====================================================
-- Migration: Add attendance table for tracking employee login/logout times
-- Date: 2024
-- Description: Records employee check-in/check-out times, work hours, and attendance status

-- Create attendance status enum
DO $$ BEGIN
    CREATE TYPE attendance_status AS ENUM ('present', 'late', 'absent');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create attendance table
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

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_attendance_employee_id ON attendance(employee_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
CREATE INDEX IF NOT EXISTS idx_attendance_status ON attendance(status);
CREATE INDEX IF NOT EXISTS idx_attendance_created_at ON attendance(created_at);

-- Create settings table for attendance configuration if it doesn't exist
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

CREATE INDEX IF NOT EXISTS idx_settings_key ON settings(key);
CREATE INDEX IF NOT EXISTS idx_settings_category ON settings(category);

-- Insert default attendance settings
INSERT INTO settings (key, value, category, data_type, description) 
VALUES 
    ('attendance.entranceTime', '08:00', 'attendance', 'string', 'Expected entrance time (HH:MM format)'),
    ('attendance.exitTime', '17:00', 'attendance', 'string', 'Expected exit time (HH:MM format)'),
    ('attendance.lateThreshold', '15', 'attendance', 'number', 'Late threshold in minutes')
ON CONFLICT (key) DO NOTHING;

-- Add comment to table
COMMENT ON TABLE attendance IS 'Employee attendance tracking with check-in/check-out times';
COMMENT ON COLUMN attendance.employee_id IS 'Reference to user who this attendance record belongs to';
COMMENT ON COLUMN attendance.check_in IS 'Login/entrance timestamp';
COMMENT ON COLUMN attendance.check_out IS 'Logout/exit timestamp';
COMMENT ON COLUMN attendance.work_hours IS 'Total hours worked (check_out - check_in)';
COMMENT ON COLUMN attendance.overtime_hours IS 'Hours worked beyond standard 8 hours';
