// Simple Mock API Server for development
const http = require('http');
const url = require('url');
const fs = require('fs');
const path = require('path');

const PORT = 3001;

// Data file paths
const dataDir = path.join(__dirname, '.mock-data');
const usersFile = path.join(dataDir, 'users.json');
const logoFile = path.join(dataDir, 'logo.png');

// Ensure data directory exists
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Default users
const DEFAULT_USERS = [
  {
    id: 'admin-001',
    username: 'admin',
    firstName: 'Admin',
    lastName: 'User',
    password: 'admin',
    role: 'admin',
  },
  {
    id: 'waiter-001',
    username: 'waiter1',
    firstName: 'John',
    lastName: 'Smith',
    password: 'waiter1',
    role: 'waiter',
  },
  {
    id: 'waiter-002',
    username: 'waiter2',
    firstName: 'Sarah',
    lastName: 'Johnson',
    password: 'waiter2',
    role: 'waiter',
  },
];

// Load users from file or initialize with defaults
let users = (() => {
  try {
    if (fs.existsSync(usersFile)) {
      const data = fs.readFileSync(usersFile, 'utf8');
      console.log('[PERSIST] Loaded users from file');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error loading users from file:', err);
  }
  console.log('[PERSIST] Using default users');
  return DEFAULT_USERS;
})();

// Save users to file
const saveUsers = () => {
  try {
    fs.writeFileSync(usersFile, JSON.stringify(users, null, 2), 'utf8');
    console.log('[PERSIST] ✅ Users saved to:', usersFile);
  } catch (err) {
    console.error('[PERSIST] ❌ Error saving users:', err);
  }
};

// Save default users on first startup
if (!fs.existsSync(usersFile)) {
  console.log('[PERSIST] Initializing default users...');
  saveUsers();
}

// Mock tables and calls storage
let tables = [];
let waiterCalls = [];

// Mock tokens - generate for all users (including newly created ones)
const tokens = {};
users.forEach(user => {
  if (!tokens[user.id]) {
    tokens[user.id] = 'token-' + user.id;
  }
});

// Mock dashboard data
const dashboardData = {
  todayRevenue: 2450.50,
  totalAsset: 15780.00,
  todayOrders: 24,
  pendingOrders: 3,
  completedOrders: 21,
  activeTables: 8,
};

const server = http.createServer((req, res) => {
  // Set CORS headers for all requests
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Content-Type', 'application/json');

  // Handle preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  console.log(`[${new Date().toISOString()}] ${req.method} ${pathname}`);

  // ===== HEALTH CHECK ENDPOINT =====
  if (pathname === '/health' && req.method === 'GET') {
    res.writeHead(200);
    res.end(JSON.stringify({ 
      status: 'healthy',
      service: 'ELOPIA Coffee API',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    }));
    return;
  }
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Content-Type', 'application/json');

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  console.log(`${req.method} ${pathname}`);

  // Login endpoint
  if (pathname === '/api/auth/login' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        console.log('[DEBUG] Raw body received:', body);
        console.log('[DEBUG] Users array length:', users.length);
        if (users.length === 0) {
          console.error('[ERROR] USERS ARRAY IS EMPTY! Seed data was lost!');
        }
        const data = JSON.parse(body);
        console.log('Login attempt:', { username: data.username, password: data.password });
        console.log('Available users:', users.map(u => ({ username: u.username, password: u.password })));
        const user = users.find((u) => u.username === data.username && u.password === data.password);
        console.log('Match found:', user ? 'YES' : 'NO');

        if (user) {
          res.writeHead(200);
          res.end(
            JSON.stringify({
              success: true,
              data: {
                user: {
                  id: user.id,
                  username: user.username,
                  firstName: user.firstName,
                  lastName: user.lastName,
                  role: user.role,
                  status: 'active',
                  restaurantId: 'rest-001',
                },
                accessToken: tokens[user.id],
                refreshToken: 'refresh-token-' + user.id,
                expiresIn: 900,
              },
              timestamp: new Date(),
            })
          );
        } else {
          res.writeHead(401);
          res.end(
            JSON.stringify({
              success: false,
              error: 'Invalid username or password',
              code: 'INVALID_CREDENTIALS',
              timestamp: new Date(),
            })
          );
        }
      } catch (error) {
        res.writeHead(400);
        res.end(
          JSON.stringify({
            success: false,
            error: 'Invalid request',
            timestamp: new Date(),
          })
        );
      }
    });
    return;
  }

  // Get current user
  if (pathname === '/api/auth/me' && req.method === 'GET') {
    const authHeader = req.headers.authorization;
    if (authHeader) {
      res.writeHead(200);
      res.end(
        JSON.stringify({
          success: true,
          data: {
            userId: 'admin-001',
            username: 'admin',
            firstName: 'Admin',
            lastName: 'User',
            role: 'admin',
            restaurantId: 'rest-001',
          },
          timestamp: new Date(),
        })
      );
    } else {
      res.writeHead(401);
      res.end(
        JSON.stringify({
          success: false,
          error: 'Unauthorized',
          timestamp: new Date(),
        })
      );
    }
    return;
  }

  // Get all users (admin only)
  if (pathname === '/api/users' && req.method === 'GET') {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      res.writeHead(401);
      res.end(
        JSON.stringify({
          success: false,
          error: 'Unauthorized',
          timestamp: new Date(),
        })
      );
      return;
    }

    res.writeHead(200);
    res.end(
      JSON.stringify({
        success: true,
        data: users.map((u) => ({
          id: u.id,
          username: u.username,
          first_name: u.firstName,
          last_name: u.lastName,
          role: u.role,
          status: 'active',
          created_at: new Date().toISOString(),
        })),
        timestamp: new Date(),
      })
    );
    return;
  }

  // Create new user (admin only)
  if (pathname === '/api/users' && req.method === 'POST') {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      res.writeHead(401);
      res.end(
        JSON.stringify({
          success: false,
          error: 'Unauthorized',
          timestamp: new Date(),
        })
      );
      return;
    }

    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const { username, firstName, lastName, password, role } = data;

        if (users.find((u) => u.username === username)) {
          res.writeHead(400);
          res.end(
            JSON.stringify({
              success: false,
              error: 'Username already exists',
              code: 'USERNAME_EXISTS',
              timestamp: new Date(),
            })
          );
          return;
        }

        const newUser = {
          id: 'user-' + Date.now(),
          username,
          firstName,
          lastName,
          password,
          role: role || 'waiter',
        };

        users.push(newUser);
        tokens[newUser.id] = 'token-' + newUser.id;
        
        console.log('[USER] Creating new user:', newUser.username);
        // Save users to file
        saveUsers();
        console.log('[USER] New user saved. Total users:', users.length);

        res.writeHead(201);
        res.end(
          JSON.stringify({
            success: true,
            data: {
              id: newUser.id,
              username: newUser.username,
              first_name: newUser.firstName,
              last_name: newUser.lastName,
              role: newUser.role,
              status: 'active',
              created_at: new Date().toISOString(),
            },
            timestamp: new Date(),
          })
        );
      } catch (error) {
        res.writeHead(400);
        res.end(
          JSON.stringify({
            success: false,
            error: 'Invalid request',
            timestamp: new Date(),
          })
        );
      }
    });
    return;
  }

  // Update user (admin only)
  if (pathname.match(/^\/api\/users\/[a-zA-Z0-9\-]+$/) && req.method === 'PUT') {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      res.writeHead(401);
      res.end(
        JSON.stringify({
          success: false,
          error: 'Unauthorized',
          timestamp: new Date(),
        })
      );
      return;
    }

    const userId = pathname.split('/').pop();
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const user = users.find((u) => u.id === userId);

        if (!user) {
          res.writeHead(404);
          res.end(
            JSON.stringify({
              success: false,
              error: 'User not found',
              timestamp: new Date(),
            })
          );
          return;
        }

        if (data.firstName) user.firstName = data.firstName;
        if (data.lastName) user.lastName = data.lastName;
        if (data.role) user.role = data.role;
        if (data.status) user.status = data.status;
        
        // Save users to file
        saveUsers();

        res.writeHead(200);
        res.end(
          JSON.stringify({
            success: true,
            data: {
              id: user.id,
              username: user.username,
              first_name: user.firstName,
              last_name: user.lastName,
              role: user.role,
              status: 'active',
              created_at: new Date().toISOString(),
            },
            timestamp: new Date(),
          })
        );
      } catch (error) {
        res.writeHead(400);
        res.end(
          JSON.stringify({
            success: false,
            error: 'Invalid request',
            timestamp: new Date(),
          })
        );
      }
    });
    return;
  }

  // Delete user (admin only)
  if (pathname.match(/^\/api\/users\/[a-zA-Z0-9\-]+$/) && req.method === 'DELETE') {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      res.writeHead(401);
      res.end(
        JSON.stringify({
          success: false,
          error: 'Unauthorized',
          timestamp: new Date(),
        })
      );
      return;
    }

    const userId = pathname.split('/').pop();
    const index = users.findIndex((u) => u.id === userId);

    if (index === -1) {
      res.writeHead(404);
      res.end(
        JSON.stringify({
          success: false,
          error: 'User not found',
          timestamp: new Date(),
        })
      );
      return;
    }

    users.splice(index, 1);
    
    // Save users to file
    saveUsers();

    res.writeHead(200);
    res.end(
      JSON.stringify({
        success: true,
        data: { message: 'User deleted' },
        timestamp: new Date(),
      })
    );
    return;
  }

  // Dashboard overview
  if (pathname === '/api/admin/dashboard/overview' && req.method === 'GET') {
    res.writeHead(200);
    res.end(
      JSON.stringify({
        success: true,
        data: dashboardData,
        timestamp: new Date(),
      })
    );
    return;
  }

  // ===== MENU ENDPOINTS =====

  // Get all menu items
  if (pathname === '/api/menu/items' && req.method === 'GET') {
    res.writeHead(200);
    res.end(
      JSON.stringify({
        success: true,
        data: [],
        timestamp: new Date(),
      })
    );
    return;
  }

  // ===== TABLE ENDPOINTS =====

  // Get all tables
  if (pathname === '/api/tables' && req.method === 'GET') {
    res.writeHead(200);
    res.end(
      JSON.stringify({
        success: true,
        data: tables,
        timestamp: new Date(),
      })
    );
    return;
  }

  // Create table
  if (pathname === '/api/tables' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        const table = JSON.parse(body);
        tables.push(table);
        res.writeHead(201);
        res.end(
          JSON.stringify({
            success: true,
            data: table,
            timestamp: new Date(),
          })
        );
      } catch (error) {
        res.writeHead(400);
        res.end(
          JSON.stringify({
            success: false,
            error: 'Invalid request',
            timestamp: new Date(),
          })
        );
      }
    });
    return;
  }

  // Get single table
  if (pathname.startsWith('/api/tables/') && req.method === 'GET' && !pathname.includes('/waiter')) {
    const tableId = pathname.replace('/api/tables/', '');
    const table = tables.find((t) => t.id === tableId);

    if (table) {
      res.writeHead(200);
      res.end(
        JSON.stringify({
          success: true,
          data: table,
          timestamp: new Date(),
        })
      );
    } else {
      res.writeHead(404);
      res.end(
        JSON.stringify({
          success: false,
          error: 'Table not found',
          timestamp: new Date(),
        })
      );
    }
    return;
  }

  // Update table - AGGRESSIVE
  if (pathname.startsWith('/api/tables/') && req.method === 'PUT') {
    const tableId = pathname.replace('/api/tables/', '');
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        const updates = JSON.parse(body);
        console.log('[TABLE-PUT] Updating table', tableId, 'with:', updates);
        
        let table = tables.find((t) => t.id === tableId);

        if (!table) {
          // AGGRESSIVE: If table doesn't exist, CREATE it
          console.log('[TABLE-PUT] Table not found, creating new table with id:', tableId);
          table = { id: tableId, ...updates };
          tables.push(table);
        } else {
          // Update existing table
          console.log('[TABLE-PUT] Table found, updating');
          Object.assign(table, updates);
        }

        console.log('[TABLE-PUT] ✅ Updated table:', table);
        res.writeHead(200);
        res.end(
          JSON.stringify({
            success: true,
            data: table,
            timestamp: new Date(),
          })
        );
      } catch (error) {
        console.error('[TABLE-PUT] Error:', error);
        res.writeHead(400);
        res.end(
          JSON.stringify({
            success: false,
            error: 'Invalid request',
            timestamp: new Date(),
          })
        );
      }
    });
    return;
  }

  // ===== WAITER CALLS ENDPOINTS =====

  // Get all waiter calls
  if (pathname === '/api/waiter-calls' && req.method === 'GET') {
    console.log('[WAITER-CALL-GET] 🔄 Returning', waiterCalls.length, 'calls');
    res.writeHead(200);
    res.end(
      JSON.stringify({
        success: true,
        data: waiterCalls,
        timestamp: new Date(),
      })
    );
    return;
  }

  // Create waiter call
  if (pathname === '/api/waiter-calls' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        const call = JSON.parse(body);
        waiterCalls.push(call);
        console.log('[WAITER-CALL-POST] ✅ Created call:', call.id, 'for table', call.tableNumber, 'assigned to:', call.assignedWaiterId || 'ALL WAITERS');
        console.log('[WAITER-CALL-POST] Total calls now:', waiterCalls.length);
        res.writeHead(201);
        res.end(
          JSON.stringify({
            success: true,
            data: call,
            timestamp: new Date(),
          })
        );
      } catch (error) {
        console.error('[WAITER-CALL-POST] ❌ Error:', error);
        res.writeHead(400);
        res.end(
          JSON.stringify({
            success: false,
            error: 'Invalid request',
            timestamp: new Date(),
          })
        );
      }
    });
    return;
  }

  // Delete waiter call
  if (pathname.startsWith('/api/waiter-calls/') && req.method === 'DELETE') {
    const callId = pathname.replace('/api/waiter-calls/', '');
    console.log('[WAITER-CALL-DELETE] 🗑️ Deleting call:', callId);
    
    const index = waiterCalls.findIndex((c) => c.id === callId);
    if (index === -1) {
      res.writeHead(404);
      res.end(
        JSON.stringify({
          success: false,
          error: 'Call not found',
          timestamp: new Date(),
        })
      );
      return;
    }

    waiterCalls.splice(index, 1);
    console.log('[WAITER-CALL-DELETE] ✅ Deleted. Total calls now:', waiterCalls.length);
    res.writeHead(200);
    res.end(
      JSON.stringify({
        success: true,
        data: { id: callId },
        timestamp: new Date(),
      })
    );
    return;
  }

  // Update waiter call
  if (pathname.startsWith('/api/waiter-calls/') && req.method === 'PUT') {
    const callId = pathname.replace('/api/waiter-calls/', '');
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        const updates = JSON.parse(body);
        const call = waiterCalls.find((c) => c.id === callId);
        console.log('[WAITER-CALL-PUT] 🔄 Updating call:', callId, 'with:', updates);

        if (!call) {
          console.log('[WAITER-CALL-PUT] ❌ Call not found:', callId);
          res.writeHead(404);
          res.end(
            JSON.stringify({
              success: false,
              error: 'Call not found',
              timestamp: new Date(),
            })
          );
          return;
        }

        Object.assign(call, updates);
        console.log('[WAITER-CALL-PUT] ✅ Call updated:', call);
        res.writeHead(200);
        res.end(
          JSON.stringify({
            success: true,
            data: call,
            timestamp: new Date(),
          })
        );
      } catch (error) {
        console.error('[WAITER-CALL-PUT] ❌ ERROR:', error);
        res.writeHead(400);
        res.end(
          JSON.stringify({
            success: false,
            error: 'Invalid request',
            timestamp: new Date(),
          })
        );
      }
    });
    return;
  }

  // Health check
  if (pathname === '/health' && req.method === 'GET') {
    res.writeHead(200);
    res.end(
      JSON.stringify({
        status: 'ok',
        timestamp: new Date(),
        environment: 'development (mock)',
      })
    );
    return;
  }

  // ===== SYSTEM ENDPOINTS =====

  // ===== SYSTEM LOGO ENDPOINTS - ULTRA AGGRESSIVE =====

  // Get system logo - SYSTEM FILE with proper content type
  if (pathname === '/api/system/logo' && req.method === 'GET') {
    if (fs.existsSync(logoFile)) {
      try {
        const logoBuffer = fs.readFileSync(logoFile);
        const stat = fs.statSync(logoFile);
        
        console.log('[SYSTEM LOGO] ✅ Serving system logo:', stat.size, 'bytes');
        
        res.writeHead(200, { 
          'Content-Type': 'image/png',
          'Content-Length': stat.size,
          'Cache-Control': 'public, max-age=31536000',
          'X-System-File': 'true'
        });
        res.end(logoBuffer);
      } catch (error) {
        console.error('[SYSTEM LOGO] ❌ Error reading logo file:', error);
        res.writeHead(204, { 'X-System-File': 'missing' });
        res.end();
      }
    } else {
      console.log('[SYSTEM LOGO] ⚠️ System logo not found');
      res.writeHead(204, { 'X-System-File': 'missing' });
      res.end();
    }
    return;
  }

  // Upload system logo - AGGRESSIVE SAVE with validation
  if (pathname === '/api/system/logo' && req.method === 'POST') {
    let chunks = [];
    req.on('data', (chunk) => {
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const body = Buffer.concat(chunks).toString('utf-8');
        
        // Validate it's a proper data URL
        if (!body.startsWith('data:image/')) {
          console.error('[SYSTEM LOGO] ❌ Invalid image format');
          res.writeHead(400);
          res.end(JSON.stringify({ 
            success: false, 
            error: 'Invalid image format - must be data URL' 
          }));
          return;
        }
        
        // Parse base64 data
        const base64Data = body.split(',')[1];
        if (!base64Data) {
          console.error('[SYSTEM LOGO] ❌ No base64 data found');
          res.writeHead(400);
          res.end(JSON.stringify({ 
            success: false, 
            error: 'No image data found' 
          }));
          return;
        }
        
        const binaryData = Buffer.from(base64Data, 'base64');
        
        // Validate minimum size (avoid tiny/corrupt images)
        if (binaryData.length < 100) {
          console.error('[SYSTEM LOGO] ❌ Image too small:', binaryData.length, 'bytes');
          res.writeHead(400);
          res.end(JSON.stringify({ 
            success: false, 
            error: 'Image too small or corrupt' 
          }));
          return;
        }
        
        // AGGRESSIVE SAVE with atomic write
        const tempFile = logoFile + '.tmp';
        fs.writeFileSync(tempFile, binaryData);
        fs.renameSync(tempFile, logoFile);
        
        console.log('[SYSTEM LOGO] ✅✅✅ SYSTEM LOGO SAVED:', binaryData.length, 'bytes');
        console.log('[SYSTEM LOGO] 📁 Location:', logoFile);
        
        res.writeHead(200);
        res.end(JSON.stringify({ 
          success: true, 
          message: 'System logo saved permanently',
          size: binaryData.length,
          location: logoFile
        }));
      } catch (error) {
        console.error('[SYSTEM LOGO] ❌ Save failed:', error);
        res.writeHead(500);
        res.end(JSON.stringify({ 
          success: false, 
          error: 'Failed to save system logo',
          details: error.message
        }));
      }
    });
    return;
  }

  // 404
  res.writeHead(404);
  res.end(
    JSON.stringify({
      success: false,
      error: 'Not found',
      timestamp: new Date(),
    })
  );
});

server.listen(PORT, 'localhost', () => {
  console.log(`\n🍽️  Mock API Server running`);
  console.log(`✓ Server: http://localhost:${PORT}`);
  console.log(`✓ Health: http://localhost:${PORT}/health`);
  console.log(`\n✓ API Endpoints:`);
  console.log(`   - POST /api/auth/login (user login)`);
  console.log(`   - GET /api/tables (all tables)`);
  console.log(`   - POST /api/tables (create table)`);
  console.log(`   - GET /api/tables/:id (get table)`);
  console.log(`   - PUT /api/tables/:id (update table)`);
  console.log(`   - GET /api/waiter-calls (all calls)`);
  console.log(`   - POST /api/waiter-calls (create call)`);
  console.log(`   - PUT /api/waiter-calls/:id (update call)\n`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} is already in use`);
  } else {
    console.error('Server error:', err);
  }
  process.exit(1);
});
