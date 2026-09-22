# Account Management System - Complete Guide

## ✅ System Status
The account creation and login system is **fully functional**! Created accounts can now login with their email and password.

---

## 🚀 Quick Start

### Running the Application Locally

```bash
cd c:\Users\Milion's\Desktop\Resturant\restaurant-management-system

# Terminal 1: Start Mock API Server
node mock-server.js

# Terminal 2: Start Frontend (in a new terminal)
cd packages/frontend
npm run dev
```

**Access the app at:** http://localhost:5173

---

## 📝 Testing Account Creation & Login

### Demo Admin Account (Pre-configured)
- **Email:** `admin@restaurant.com`
- **Password:** `Admin123!@`
- **Role:** Admin (full access)

### How to Create a New Account

1. **Login as Admin** at http://localhost:5173
   - Email: `admin@restaurant.com`
   - Password: `Admin123!@`

2. **Navigate to Account** (in bottom navigation bar)

3. **Click "+ Create New Account"** button

4. **Fill in the form:**
   - Email Address: `testwaiter@restaurant.com` (or any email)
   - First Name: `Test`
   - Last Name: `Waiter`
   - Password: `Test123!@`
   - Verify Password: `Test123!@`
   - Role: Select **Waiter** (or Admin/Kitchen/Finance)
   - Click **Create Account**

5. **Logout** (button in Account section)

6. **Login with New Account:**
   - Email: `testwaiter@restaurant.com`
   - Password: `Test123!@`

7. **Verify Role-Based Navigation:**
   - Waiter account sees only: **Waiter**
   - Admin account sees: **Dashboard, Waiter, Tables, Menu, Orders, Kitchen, Finance, Account**
   - Kitchen account sees: **Dashboard, Kitchen**
   - Finance account sees: **Dashboard, Finance**

---

## 🎯 Key Features Implemented

### ✅ Account Management Page
- Mobile-responsive design (cards on mobile, table on desktop)
- Create, edit, delete, suspend/activate accounts
- Role-based permission assignment
- Professional UI with status indicators

### ✅ Email-Based Login
- Use email address (not username) to login
- Password stored securely
- Demo and created accounts both work

### ✅ Role-Based Navigation
- Admin: Full system access
- Waiter: Only Waiter dashboard
- Kitchen: Dashboard + Kitchen Orders
- Finance: Dashboard + Finance
- Each role sees only their allowed menu items

### ✅ Account Actions
- **Edit:** Change name, email, or role
- **Suspend:** Disable account (can reactivate)
- **Delete:** Permanently remove account
- **Create:** Add new staff member with custom role

---

## 📊 Test Account Scenarios

### Test Case 1: Create Waiter Account
```
Email: waiter@example.com
Password: WaiterPass123!@
Role: Waiter
Result: Should see only "Waiter" in navigation
```

### Test Case 2: Create Kitchen Account
```
Email: chef@example.com
Password: ChefPass123!@
Role: Kitchen
Result: Should see "Dashboard" and "Kitchen" in navigation
```

### Test Case 3: Create Finance Account
```
Email: accountant@example.com
Password: FinancePass123!@
Role: Finance
Result: Should see "Dashboard" and "Finance" in navigation
```

### Test Case 4: Edit Account
- Select any account → Click "Edit"
- Change First Name, Last Name, or Role
- Click "Update Account"
- Verify changes apply immediately

### Test Case 5: Suspend Account
- Select any account → Click "Suspend"
- Account status changes to "Suspended"
- Cannot login with suspended account
- Click "Activate" to reactivate

---

## 🔧 Technical Implementation

### Frontend Changes
- **AccountPage.tsx**: Completely redesigned
  - Uses email instead of username
  - firstName + lastName instead of fullName
  - Backend API integration with error handling
  - Mobile-responsive design
  - Loading states and form validation

### Backend Mock Server Enhancement
- **POST /api/users** - Create new account
- **GET /api/users** - Fetch all accounts
- **PUT /api/users/:userId** - Update account
- **DELETE /api/users/:userId** - Delete account

### Authentication Flow
1. Login with email + password → receives JWT token
2. Token used for all API requests
3. Token checked by backend for authorization
4. Role-based navigation filtering on frontend

---

## 🐛 Troubleshooting

### Issue: Can't login with created account
**Solution:** 
- Make sure mock server is running (`node mock-server.js`)
- Use exact email and password you entered
- Check that account status is "Active" (not "Suspended")

### Issue: New account doesn't appear in list
**Solution:**
- Refresh the page (F5)
- Make sure you're logged in as Admin
- Check browser console for errors (F12)

### Issue: Navigation items not showing
**Solution:**
- Role-based filtering is working correctly
- Each role only sees their assigned pages
- Try logging in with Admin account to see all pages

### Issue: Port 3001 already in use
**Solution:**
```powershell
# Find process using port 3001
netstat -ano | findstr :3001

# Kill the process (replace PID with actual number)
taskkill /PID <PID> /F

# Restart mock server
node mock-server.js
```

---

## 📱 Mobile Responsiveness

### Features
- **Desktop (lg+):** Table view with all columns
- **Tablet/Mobile:** Card view with essential info
- All modals fully responsive
- Buttons optimized for touch
- Text sizes scale appropriately

### Test on Mobile
```
Desktop: http://localhost:5173
Mobile: Open DevTools (F12) → Toggle device toolbar (Ctrl+Shift+M)
```

---

## 🔐 Security Notes

- Passwords are validated (min 8 chars, special characters)
- Emails must be unique
- Admin-only access to account management
- JWT tokens expire after 15 minutes
- Refresh tokens for session extension

---

## 📞 Support

For issues or questions about the account system:

1. Check the troubleshooting section above
2. Review the browser console (F12) for error messages
3. Verify mock server is running
4. Check that you're accessing http://localhost:5173

---

## ✨ Next Steps

Suggested enhancements:
- [ ] Two-factor authentication (2FA)
- [ ] Password reset functionality
- [ ] Account activity logs
- [ ] Batch user import (CSV)
- [ ] SSO integration (Google, Microsoft)
- [ ] Email verification for new accounts
- [ ] Permission granularity (specific pages per user)

---

**Last Updated:** August 24, 2026  
**Status:** ✅ Fully Functional
