# 🔥 URGENT: RUN THIS MIGRATION NOW!

## Before the backend can show passwords, you MUST add the password column to the database.

### Local Development:
```bash
cd restaurant-management-system
node add-password-column.js
```

### Production (Render/Railway/etc):
1. Connect to your production database
2. Run this SQL:
```sql
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS password VARCHAR(255);
```

OR upload and run the `add-password-column.js` script on your server:
```bash
# Upload add-password-column.js to server
# Set DATABASE_URL environment variable
# Run:
node add-password-column.js
```

## After Migration:
1. Restart your backend server
2. Login as admin
3. Go to Account page
4. Edit each user and set their password (existing users will have NULL)
5. Click the eye icon to show/hide passwords

## Verification:
- Open browser console
- Look for: `🔥🔥 [ACCOUNT] User <username>: password from API = "..."`
- If you see actual passwords (not null), it's working!
