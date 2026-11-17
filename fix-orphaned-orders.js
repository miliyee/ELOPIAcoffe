#!/usr/bin/env node

/**
 * Fix orphaned orders - assign kitchen1 to all orders without assignedKitchen field
 * Run this once after deployment to fix existing broken orders
 */

const https = require('https');

const API_URL = 'https://elopiacoffe.onrender.com/api/orders/fix-orphaned';

console.log('🔧 Fixing orphaned orders...');
console.log(`Calling: ${API_URL}`);

const postData = JSON.stringify({});

const options = {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(postData)
  }
};

const req = https.request(API_URL, options, (res) => {
  let data = '';

  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    try {
      const response = JSON.parse(data);
      if (response.success) {
        console.log(`✅ ${response.message}`);
        console.log(`   Modified: ${response.modifiedCount} orders`);
      } else {
        console.error(`❌ Error: ${response.error}`);
      }
    } catch (err) {
      console.error('❌ Failed to parse response:', data);
    }
  });
});

req.on('error', (err) => {
  console.error('❌ Request failed:', err.message);
});

req.write(postData);
req.end();
