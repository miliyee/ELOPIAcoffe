import { query } from '../config/database';

const migrateUsername = async () => {
  try {
    console.log('📋 Running username migration...\n');

    // Check if username column exists
    const checkColumn = await query(
      `SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'username'
      )`
    );

    if (checkColumn.rows[0].exists) {
      console.log('✓ Username column already exists. Migration complete.');
      process.exit(0);
    }

    // Step 1: Add username column
    console.log('Adding username column...');
    await query('ALTER TABLE users ADD COLUMN username VARCHAR(100) UNIQUE');
    console.log('✓ Username column added');

    // Step 2: Generate usernames from email for existing users
    console.log('Generating usernames from emails...');
    await query(
      `UPDATE users 
       SET username = LOWER(SUBSTRING(email, 1, POSITION('@' IN email) - 1))
       WHERE username IS NULL AND email IS NOT NULL`
    );
    console.log('✓ Usernames generated');

    // Step 3: Handle duplicates by appending random suffix
    console.log('Handling duplicate usernames...');
    const duplicates = await query(
      `SELECT username FROM users 
       WHERE username IS NOT NULL 
       GROUP BY username HAVING COUNT(*) > 1`
    );

    for (const row of duplicates.rows) {
      const users = await query(
        'SELECT id, username FROM users WHERE username = $1',
        [row.username]
      );
      
      // Keep first user, modify others
      for (let i = 1; i < users.rows.length; i++) {
        const newUsername = `${row.username}_${i}`;
        await query(
          'UPDATE users SET username = $1 WHERE id = $2',
          [newUsername, users.rows[i].id]
        );
      }
    }
    console.log('✓ Duplicate usernames handled');

    // Step 4: Generate usernames for null entries (if any)
    console.log('Generating usernames for null entries...');
    const nullUsers = await query(
      'SELECT id FROM users WHERE username IS NULL'
    );

    for (const row of nullUsers.rows) {
      const randStr = Math.random().toString(36).substring(2, 8);
      await query(
        'UPDATE users SET username = $1 WHERE id = $2',
        [`user_${randStr}`, row.id]
      );
    }
    console.log('✓ Null entries handled');

    // Step 5: Make username NOT NULL
    console.log('Finalizing schema...');
    await query('ALTER TABLE users ALTER COLUMN username SET NOT NULL');
    console.log('✓ Username column is now NOT NULL');

    // Step 6: Create index if not exists
    try {
      await query('CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)');
      console.log('✓ Username index created');
    } catch (e) {
      console.log('✓ Username index already exists');
    }

    console.log('\n✨ Username migration completed successfully!\n');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
};

migrateUsername();
