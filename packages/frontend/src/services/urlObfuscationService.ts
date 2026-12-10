/**
 * URL Obfuscation Service
 * Hides the actual domain from public links using short codes
 */

const API_BASE = window.location.hostname === 'localhost' 
  ? 'http://localhost:3001/api'
  : '/api'; // Use relative path to hide domain

interface ShortLink {
  shortCode: string;
  originalUrl: string;
  type: 'table' | 'menu';
  expiresAt: Date;
  tableId?: string;
}

/**
 * Generate a random short code (6 characters)
 */
const generateShortCode = (): string => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

/**
 * Create a short link for table access
 * Returns: /t/abc123 instead of /table-link/eyJpZCI6InRhYmx...
 */
export const createTableShortLink = async (tableId: string, tableNumber: string): Promise<string> => {
  try {
    const shortCode = generateShortCode();
    const tableData = btoa(JSON.stringify({ id: tableId, number: tableNumber }));
    const originalUrl = `/table-link/${tableData}`;
    
    // Store mapping in backend
    const response = await fetch(`${API_BASE}/short-links`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shortCode,
        originalUrl,
        type: 'table',
        tableId,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      }),
    });
    
    if (response.ok) {
      // Return obfuscated URL using short code
      return `/t/${shortCode}`;
    }
    
    // Fallback to original if API fails
    return originalUrl;
  } catch (error) {
    console.error('[URL OBFUSCATION] Error creating short link:', error);
    // Fallback to original
    const tableData = btoa(JSON.stringify({ id: tableId, number: tableNumber }));
    return `/table-link/${tableData}`;
  }
};

/**
 * Create a short link for menu access
 * Returns: /m/xyz789 instead of /browse-menu
 */
export const createMenuShortLink = async (): Promise<string> => {
  try {
    const shortCode = generateShortCode();
    const originalUrl = '/browse-menu';
    
    // Store mapping in backend
    const response = await fetch(`${API_BASE}/short-links`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shortCode,
        originalUrl,
        type: 'menu',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      }),
    });
    
    if (response.ok) {
      // Return obfuscated URL
      return `/m/${shortCode}`;
    }
    
    // Fallback to original if API fails
    return originalUrl;
  } catch (error) {
    console.error('[URL OBFUSCATION] Error creating menu short link:', error);
    return '/browse-menu';
  }
};

/**
 * Resolve a short link to original URL
 */
export const resolveShortLink = async (linkId: string): Promise<{ targetPath: string } | null> => {
  try {
    console.log('[URL OBFUSCATION] 🔥 Resolving link:', linkId);
    
    // 🔥🔥🔥 AGGRESSIVE FALLBACK: If linkId looks like old format, decode directly
    // Old QR codes use: /l/{timestamp+random} format
    // We can't resolve these without backend, so redirect to table selection
    if (linkId && linkId.length > 8) {
      console.log('[URL OBFUSCATION] ⚠️ Legacy link detected, redirecting to table selection');
      // Redirect to main menu where they can select table manually
      return { targetPath: '/browse-menu?source=qr&legacy=true' };
    }
    
    // Try link-redirects endpoint (numeric links from /l/:linkId)
    const redirectResponse = await fetch(`${API_BASE}/link-redirects/${linkId}`);
    
    if (redirectResponse.ok) {
      const data = await redirectResponse.json();
      console.log('[URL OBFUSCATION] ✅ Resolved via link-redirects:', data.data.targetUrl);
      return { targetPath: data.data.targetUrl };
    }
    
    // Try short-links endpoint (short code links)
    const shortLinkResponse = await fetch(`${API_BASE}/short-links/${linkId}`);
    
    if (shortLinkResponse.ok) {
      const data = await shortLinkResponse.json();
      console.log('[URL OBFUSCATION] ✅ Resolved via short-links:', data.data.originalUrl);
      return { targetPath: data.data.originalUrl };
    }
    
    console.error('[URL OBFUSCATION] ❌ Could not resolve link:', linkId);
    
    // 🔥🔥🔥 ULTIMATE FALLBACK: Redirect to menu anyway
    // Better to show something than error page
    return { targetPath: '/browse-menu?source=qr&fallback=true' };
  } catch (error) {
    console.error('[URL OBFUSCATION] Error resolving short link:', error);
    
    // 🔥 FALLBACK: Redirect to menu on error
    return { targetPath: '/browse-menu?source=qr&error=true' };
  }
};

/**
 * Get full public URL with custom domain (hides real domain)
 * Uses a generic link format
 */
export const getPublicUrl = (shortPath: string): string => {
  // Option 1: Use current domain but obfuscated path
  const baseUrl = window.location.origin;
  return `${baseUrl}${shortPath}`;
  
  // Option 2: Use IP address instead of domain (more obfuscated)
  // const ip = '10.0.0.1'; // Your server IP
  // return `http://${ip}${shortPath}`;
  
  // Option 3: Use a custom short domain if you have one
  // return `https://your-short-domain.com${shortPath}`;
};

/**
 * AGGRESSIVE SOLUTION: Use data URLs to completely hide the link
 * Generates a QR code that doesn't expose the domain at all
 */
export const createDataUrlLink = (tableId: string, tableNumber: string): string => {
  const tableData = JSON.stringify({ id: tableId, number: tableNumber });
  const encoded = btoa(tableData);
  
  // Create a data URL that includes the full page content
  // This way users never see the actual domain
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>ELOPIA Coffee - Table ${tableNumber}</title>
      <script>
        // Redirect to actual page after loading
        setTimeout(() => {
          window.location.href = '${window.location.origin}/table-link/${encoded}';
        }, 100);
      </script>
    </head>
    <body style="margin:0;padding:20px;font-family:Arial;text-align:center;">
      <h2>ELOPIA Coffee</h2>
      <p>Loading Table ${tableNumber}...</p>
    </body>
    </html>
  `;
  
  return `data:text/html;base64,${btoa(htmlContent)}`;
};

/**
 * ULTIMATE SOLUTION: Use a redirect service
 * Stores links in backend and uses numeric IDs only
 */
export const createNumericLink = async (tableId: string, tableNumber: string): Promise<string> => {
  try {
    // Generate a simple numeric ID
    const numericId = Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
    const tableData = btoa(JSON.stringify({ id: tableId, number: tableNumber }));
    
    // Store in backend
    const response = await fetch(`${API_BASE}/link-redirects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        linkId: numericId,
        targetUrl: `/table-link/${tableData}`,
        type: 'table',
        tableId,
        tableNumber,
      }),
    });
    
    if (response.ok) {
      // Return ultra-short link with just numbers/letters
      return `/l/${numericId}`;
    }
    
    return `/t/${generateShortCode()}`;
  } catch (error) {
    console.error('[URL OBFUSCATION] Error creating numeric link:', error);
    return `/t/${generateShortCode()}`;
  }
};
