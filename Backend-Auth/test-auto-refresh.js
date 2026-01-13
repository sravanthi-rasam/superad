/**
 * Test script to verify automatic token refresh
 * 
 * Usage:
 * 1. First login and copy the accessToken from response
 * 2. Update ACCESS_TOKEN and REFRESH_TOKEN below
 * 3. Wait 61+ seconds (for token to expire)
 * 4. Run: node test-auto-refresh.js
 */

const ACCESS_TOKEN = 'YOUR_ACCESS_TOKEN_HERE';
const REFRESH_TOKEN = 'YOUR_REFRESH_TOKEN_HERE';
const XSRF_TOKEN = 'YOUR_XSRF_TOKEN_HERE';
const TENANT_ID = 'superadmin';
const BASE_URL = 'http://localhost:8001';

async function testAutoRefresh() {
  console.log('🧪 Testing Automatic Token Refresh\n');
  
  // Step 1: Try to call /roles with expired token
  console.log('1️⃣ Calling GET /roles with expired access token...');
  
  try {
    const response = await fetch(`${BASE_URL}/roles`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${ACCESS_TOKEN}`,
        'X-CSRF-Token': XSRF_TOKEN,
        'x-tenant-id': TENANT_ID,
        'Content-Type': 'application/json'
      },
      credentials: 'include'
    });
    
    const data = await response.json();
    
    console.log(`   Status: ${response.status}`);
    console.log(`   Response:`, JSON.stringify(data, null, 2));
    
    if (response.status === 200) {
      console.log('\n✅ SUCCESS: Token was automatically refreshed and request succeeded!');
      console.log('   Check the server logs for "[Auto-Refresh] Token automatically refreshed"');
    } else if (response.status === 401) {
      console.log('\n❌ FAILED: Got 401 - Token refresh did not work');
      console.log('   Error:', data.error);
    } else {
      console.log('\n⚠️  Unexpected status code');
    }
    
    // Check for Set-Cookie headers (new tokens)
    const setCookieHeaders = response.headers.get('set-cookie');
    if (setCookieHeaders) {
      console.log('\n🍪 New cookies set:', setCookieHeaders);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// Instructions
console.log(`
📋 Instructions:
1. Login first: POST ${BASE_URL}/auth/login
   - Headers: x-tenant-id: ${TENANT_ID}
   - Body: { "username": "superadmin@exe.in", "password": "Admin@123" }
   
2. Copy the accessToken, refreshToken, and xsrfToken from response

3. Update the constants at the top of this file

4. Wait 61+ seconds for the token to expire (it's set to 60 seconds)

5. Run this script: node test-auto-refresh.js

6. Check the server terminal for:
   - "[Auto-Refresh] Token automatically refreshed and request continued"
   - "GET /roles 200"
`);

// Run test if tokens are set
if (ACCESS_TOKEN !== 'YOUR_ACCESS_TOKEN_HERE') {
  testAutoRefresh();
} else {
  console.log('⚠️  Please update ACCESS_TOKEN, REFRESH_TOKEN, and XSRF_TOKEN in this file first!');
}

