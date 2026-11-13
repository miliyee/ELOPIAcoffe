/**
 * Test script to verify rate limiting on /api/waiter-calls endpoint
 * 
 * Expected behavior:
 * - Should allow 60 requests per minute (1 per second)
 * - At 3-second intervals: 20 requests per minute - should never hit 429
 * - At 0.5-second intervals: 120 requests per minute - should hit 429
 */

const BASE_URL = 'http://localhost:3001';

async function testRateLimiting() {
  console.log('🧪 Testing rate limiting on /api/waiter-calls endpoint\n');
  
  // Test 1: Normal polling at 3 second intervals (should never hit 429)
  console.log('Test 1: Polling at 3-second intervals (20 req/min)');
  console.log('Expected: All requests should succeed');
  console.log('---------------------------------------------------');
  
  let successCount = 0;
  let failCount = 0;
  
  for (let i = 0; i < 10; i++) {
    try {
      const response = await fetch(`${BASE_URL}/api/waiter-calls`);
      if (response.ok) {
        successCount++;
        console.log(`✅ Request ${i + 1}/10: Success (200 OK)`);
      } else if (response.status === 429) {
        failCount++;
        console.log(`❌ Request ${i + 1}/10: Rate limited (429)`);
      } else {
        console.log(`⚠️  Request ${i + 1}/10: Unexpected status ${response.status}`);
      }
      
      // Wait 3 seconds between requests
      if (i < 9) {
        await new Promise(resolve => setTimeout(resolve, 3000));
      }
    } catch (error) {
      console.error(`❌ Request ${i + 1}/10: Error -`, error.message);
    }
  }
  
  console.log(`\n📊 Results: ${successCount} succeeded, ${failCount} rate-limited\n`);
  
  if (failCount === 0) {
    console.log('✅ Test 1 PASSED: No rate limiting at 3-second intervals\n');
  } else {
    console.log('❌ Test 1 FAILED: Should not be rate limited at 3-second intervals\n');
  }
  
  // Test 2: Aggressive polling (should hit 429)
  console.log('\nTest 2: Aggressive polling at 0.5-second intervals (120 req/min)');
  console.log('Expected: Should hit rate limit after ~30 requests in 30 seconds');
  console.log('---------------------------------------------------');
  
  let aggressiveSuccess = 0;
  let aggressiveFail = 0;
  let hitRateLimit = false;
  
  for (let i = 0; i < 40; i++) {
    try {
      const response = await fetch(`${BASE_URL}/api/waiter-calls`);
      if (response.ok) {
        aggressiveSuccess++;
        console.log(`✅ Request ${i + 1}/40: Success (200 OK)`);
      } else if (response.status === 429) {
        aggressiveFail++;
        hitRateLimit = true;
        console.log(`❌ Request ${i + 1}/40: Rate limited (429) - Expected!`);
      } else {
        console.log(`⚠️  Request ${i + 1}/40: Unexpected status ${response.status}`);
      }
      
      // Wait 0.5 seconds between requests (aggressive)
      if (i < 39) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    } catch (error) {
      console.error(`❌ Request ${i + 1}/40: Error -`, error.message);
    }
  }
  
  console.log(`\n📊 Results: ${aggressiveSuccess} succeeded, ${aggressiveFail} rate-limited\n`);
  
  if (hitRateLimit) {
    console.log('✅ Test 2 PASSED: Rate limiting is working correctly\n');
  } else {
    console.log('⚠️  Test 2 WARNING: Rate limiting may not be active or limit is too high\n');
  }
  
  console.log('🎉 All tests completed!');
}

testRateLimiting().catch(console.error);
