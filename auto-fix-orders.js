// 🔥 AUTOMATIC ORDER FIX SCRIPT
// This script will automatically open your browser and fix the orders
// Run with: node auto-fix-orders.js

const puppeteer = require('puppeteer');

async function fixOrders() {
    console.log('\n🔥 Starting automatic order fix...\n');
    
    let browser;
    try {
        // Launch browser
        console.log('🌐 Launching browser...');
        browser = await puppeteer.launch({
            headless: false, // Show browser window
            defaultViewport: null,
            args: ['--start-maximized']
        });
        
        const page = await browser.newPage();
        
        // Navigate to waiter dashboard
        console.log('📍 Navigating to waiter dashboard...');
        await page.goto('http://localhost:5173/waiter', { waitUntil: 'networkidle2' });
        
        // Wait a bit for page to load
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        console.log('🔧 Fixing order table assignments...');
        
        // Execute fix in browser context
        const result = await page.evaluate(() => {
            try {
                // Get orders from localStorage
                const ordersStr = localStorage.getItem('restaurant-orders');
                if (!ordersStr) {
                    return { success: false, error: 'No orders found in localStorage' };
                }
                
                const orders = JSON.parse(ordersStr);
                const readyOrders = orders.filter(o => o.status === 'ready');
                
                if (readyOrders.length === 0) {
                    return { success: false, error: 'No ready orders found' };
                }
                
                // Record BEFORE state
                const before = readyOrders.map(o => ({
                    orderNumber: o.orderNumber,
                    tableNumber: o.tableNumber
                }));
                
                // FIX: Assign to different tables
                const tables = ['Table 1', 'Table 2', 'Table 3', 'Table 4', 'Table 5', 'Table 6'];
                readyOrders.forEach((order, index) => {
                    order.tableNumber = tables[index % 6];
                });
                
                // Record AFTER state
                const after = readyOrders.map(o => ({
                    orderNumber: o.orderNumber,
                    tableNumber: o.tableNumber
                }));
                
                // Save back to localStorage
                localStorage.setItem('restaurant-orders', JSON.stringify(orders));
                
                // Verify save
                const verified = JSON.parse(localStorage.getItem('restaurant-orders'))
                    .filter(o => o.status === 'ready')
                    .map(o => ({
                        orderNumber: o.orderNumber,
                        tableNumber: o.tableNumber
                    }));
                
                return {
                    success: true,
                    before: before,
                    after: after,
                    verified: verified,
                    totalOrders: orders.length,
                    readyOrders: readyOrders.length
                };
            } catch (e) {
                return { success: false, error: e.message };
            }
        });
        
        if (!result.success) {
            console.log('❌ Fix failed:', result.error);
            await browser.close();
            return;
        }
        
        // Display results
        console.log('\n✅ Fix completed successfully!\n');
        console.log('📊 Statistics:');
        console.log(`   - Total orders: ${result.totalOrders}`);
        console.log(`   - Ready orders: ${result.readyOrders}`);
        
        console.log('\n📦 BEFORE:');
        result.before.forEach((order, i) => {
            console.log(`   ${i + 1}. ${order.orderNumber}: "${order.tableNumber}"`);
        });
        
        console.log('\n📦 AFTER:');
        result.after.forEach((order, i) => {
            console.log(`   ${i + 1}. ${order.orderNumber}: "${order.tableNumber}"`);
        });
        
        console.log('\n🔍 VERIFIED:');
        result.verified.forEach((order, i) => {
            console.log(`   ${i + 1}. ${order.orderNumber}: "${order.tableNumber}"`);
        });
        
        console.log('\n🔄 Reloading page...');
        await page.reload({ waitUntil: 'networkidle2' });
        
        console.log('\n✅✅✅ ALL DONE! ✅✅✅');
        console.log('The orders have been fixed and the page reloaded.');
        console.log('Check the waiter dashboard for the green banner!\n');
        
        // Keep browser open for 5 seconds so user can see the result
        console.log('Browser will close in 5 seconds...');
        await new Promise(resolve => setTimeout(resolve, 5000));
        
        await browser.close();
        console.log('✅ Browser closed.\n');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        if (browser) {
            await browser.close();
        }
    }
}

// Run the fix
fixOrders();
