#!/usr/bin/env node

/**
 * EMERGENCY: Delete all waiter calls from MongoDB
 * This will stop the endless calling issue
 */

const https = require('https');

const API_URL = 'https://elopiacoffe.onrender.com/api/waiter-calls';

async function getAllCalls() {
  return new Promise((resolve, reject) => {
    https.get(API_URL, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          resolve(response.data || []);
        } catch (err) {
          reject(err);
        }
      });
    }).on('error', reject);
  });
}

async function deleteCall(callId) {
  return new Promise((resolve, reject) => {
    const options = {
      method: 'DELETE'
    };

    const req = https.request(`${API_URL}/${callId}`, options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          resolve(response);
        } catch (err) {
          reject(err);
        }
      });
    });

    req.on('error', reject);
    req.end();
  });
}

async function main() {
  console.log('🔥 EMERGENCY: Cleaning all waiter calls...\n');

  // Get all calls
  console.log('📥 Fetching all waiter calls...');
  const calls = await getAllCalls();
  console.log(`   Found ${calls.length} calls\n`);

  if (calls.length === 0) {
    console.log('✅ No calls to delete');
    return;
  }

  console.log('🗑️  Deleting all calls...\n');

  for (const call of calls) {
    try {
      const callId = call._id || call.id;
      console.log(`   Deleting call ${callId}...`);
      await deleteCall(callId);
      console.log(`   ✅ Deleted`);
    } catch (err) {
      console.log(`   ❌ Error: ${err.message}`);
    }
  }

  console.log(`\n✅ Done! Deleted ${calls.length} calls`);
  console.log('   All waiter calls have been cleared\n');
}

main().catch(err => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});
