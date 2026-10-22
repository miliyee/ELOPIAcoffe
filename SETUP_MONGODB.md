# MongoDB Atlas Setup Guide

## 🎯 Purpose
Switch from mock server (in-memory data) to real MongoDB Atlas for:
- ✅ Multi-device access
- ✅ Data persistence across browsers
- ✅ Real-time sync between users
- ✅ Production-ready deployment

---

## 📋 Step-by-Step Setup

### 1. Get Your MongoDB Atlas Connection String

You mentioned you have an active MongoDB URL. It should look like:
```
mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/database?retryWrites=true&w=majority
```

### 2. Update the `.env` File

Open: `c:\Users\Milion's\Desktop\Desktop\Resturant\restaurant-management-system\.env`

Replace with your actual values:
```env
PORT=3001
NODE_ENV=production

# Your MongoDB Atlas URL - replace BOTH lines below
MONGODB_URI=mongodb+srv://elopia:<db_password>@cluster0.xxxxx.mongodb.net/elopia-coffee?retryWrites=true&w=majority
DB_PASSWORD=YourActualPasswordHere

FRONTEND_URL=http://localhost:5173
```

**Important:**
- Replace `<db_password>` placeholder in the MONGODB_URI with the text `<db_password>` (keep it as-is)
- Set `DB_PASSWORD` to your actual MongoDB password
- The server will automatically replace `<db_password>` in the URI with your actual password

**Example:**
```env
MONGODB_URI=mongodb+srv://elopia:<db_password>@cluster0.abc123.mongodb.net/elopia-coffee?retryWrites=true&w=majority
DB_PASSWORD=MySecret123!
```

### 3. Stop Mock Server & Start Real Server

**Stop the mock server** (if running):
- Press `Ctrl+C` in the terminal running `mock-server.js`

**Start the real MongoDB server:**
```powershell
cd "C:\Users\Milion's\Desktop\Desktop\Resturant\restaurant-management-system"
node server.js
```

**Keep frontend running:**
```powershell
# In a separate terminal
cd "C:\Users\Milion's\Desktop\Desktop\Resturant\restaurant-management-system\packages\frontend"
npx vite
```

### 4. Verify Connection

You should see:
```
🚀 Starting ELOPIA Coffee Server...
✅ MongoDB connected successfully
📍 Database: MongoDB Atlas
🍽️  Server running on port 3001
```

If you see errors, double-check:
- ✅ MONGODB_URI is correct (with `<db_password>` placeholder)
- ✅ DB_PASSWORD matches your actual password
- ✅ MongoDB Atlas IP whitelist includes your IP (or use 0.0.0.0/0 for all IPs)

### 5. Test Multi-Device Access

1. **Login on Device 1** (your computer):
   - Open: http://localhost:5173
   - Login with: `admin` / `admin`
   - Create a table

2. **Access from Device 2** (phone/tablet on same network):
   - Find your computer's local IP: `ipconfig` (look for IPv4)
   - Example: `192.168.1.100`
   - Open: `http://192.168.1.100:5173`
   - Login with same credentials
   - You should see the same table!

3. **Access from Device 3** (different browser):
   - Open incognito/private window
   - Go to: http://localhost:5173
   - Login and verify data syncs

---

## 🌐 For Production Deployment

Once MongoDB is connected, you can deploy to:
- **Render.com** (recommended)
- **Vercel**
- **Railway**
- **Heroku**

The same MongoDB Atlas database will work across all deployments.

---

## 🔑 Default Credentials

After first startup with MongoDB, these users are automatically created:

| Username | Password | Role |
|----------|----------|------|
| `admin` | `admin` | Admin |
| `waiter1` | `waiter1` | Waiter |
| `waiter2` | `waiter2` | Waiter |

**⚠️ Change these passwords in production!**

---

## 🛠️ Troubleshooting

### Error: "MongoNetworkError"
- Check your internet connection
- Verify MongoDB Atlas cluster is running
- Check IP whitelist in MongoDB Atlas

### Error: "Authentication failed"
- Verify DB_PASSWORD is correct
- Check username in MONGODB_URI matches your MongoDB user

### Error: "EADDRINUSE"
- Port 3001 is already in use
- Stop mock-server.js first
- Or change PORT in .env

### Data not syncing between devices
- Verify both devices use the real server (not mock-server.js)
- Check browser console for API errors
- Ensure FRONTEND_URL is accessible from other devices

---

## 📞 Need Help?

Provide me with:
1. Your MongoDB Atlas connection string (hide password with `***`)
2. Error messages from the console
3. What device/browser you're testing on

Example:
```
MONGODB_URI=mongodb+srv://elopia:***@cluster0.abc123.mongodb.net/elopia-coffee?retryWrites=true&w=majority
Error: MongoNetworkError: connection refused
Device: Chrome on Windows 11
```
