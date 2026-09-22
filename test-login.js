// Test script to verify mock server login endpoint
const http = require('http');

function testLogin(username, password) {
  console.log(`\n🔐 Testing login: ${username} / ${password}`);
  
  const data = JSON.stringify({ username, password });
  
  const options = {
    hostname: 'localhost',
    port: 3001,
    path: '/api/auth/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': data.length,
    },
  };

  const req = http.request(options, (res) => {
    let body = '';
    
    res.on('data', (chunk) => {
      body += chunk;
    });
    
    res.on('end', () => {
      console.log(`Status: ${res.statusCode}`);
      try {
        const response = JSON.parse(body);
        if (response.success) {
          console.log('✅ LOGIN SUCCESS!');
          console.log(`User: ${response.data.user.username}`);
          console.log(`Role: ${response.data.user.role}`);
          console.log(`Token: ${response.data.accessToken}`);
        } else {
          console.log(`❌ LOGIN FAILED: ${response.error}`);
        }
      } catch (e) {
        console.log(`❌ Parse error: ${e.message}`);
        console.log(`Response: ${body}`);
      }
    });
  });

  req.on('error', (error) => {
    console.error(`❌ Request failed: ${error.message}`);
  });

  req.write(data);
  req.end();
}

// Test all demo accounts
console.log('🚀 Testing Mock Server Login Endpoint');
console.log('=====================================');

testLogin('admin', 'Admin123!@');
setTimeout(() => testLogin('waiter', 'Waiter123!@'), 500);
setTimeout(() => testLogin('kitchen', 'Kitchen123!@'), 1000);
setTimeout(() => testLogin('finance', 'Finance123!@'), 1500);
setTimeout(() => testLogin('admin', 'wrongpassword'), 2000);
