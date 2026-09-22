# Fix: Clear Browser's Saved Password

## The Problem
Your browser has **remembered a wrong password** (`Admin123!@`) and is automatically filling it in. This is why you keep getting 401 errors.

## Solution: Clear the Saved Password

### For Chrome/Edge/Brave

1. Click the **three dots menu** (⋮) in the top right
2. Go to **Settings**
3. Click **Autofill** in the left menu
4. Click **Passwords**
5. Search for `localhost:5173` or `localhost:3001`
6. Click the **trash icon** next to any saved passwords
7. Close Settings

### For Firefox

1. Click the **hamburger menu** (☰) in the top right
2. Click **Settings**
3. Go to **Privacy & Security** (left menu)
4. Scroll to **Logins and Passwords**
5. Click **Saved Logins**
6. Search for `localhost`
7. Select and delete any saved credentials
8. Close

### For Safari (Mac)

1. Click **Safari** menu
2. Go to **Settings**
3. Click **Password** tab
4. Search for `localhost`
5. Select and delete

## After Clearing

1. **Refresh the login page**: Ctrl+F5
2. **The password field should be empty now** (no autofill)
3. **Click the blue "Login as Admin" button**
4. Should login successfully ✅

## Alternative: Use Incognito Window

If you don't want to clear saved passwords, just use an **Incognito/Private window**:
- Windows: **Ctrl+Shift+N**
- Mac: **Cmd+Shift+N**
- Firefox: **Ctrl+Shift+P**

Then go to http://localhost:5173 in the incognito window - it won't have any saved passwords.

## Verify It Worked

After clearing or using incognito:
1. Go to login page
2. Click in the password field
3. You should **NOT** see a dropdown with `Admin123!@`
4. Now try logging in with the correct password: `admin`

