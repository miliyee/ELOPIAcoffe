# ============================================
# Change First Ready Order to Table 4
# This will make the order visible to Zeryehun
# ============================================

Write-Host ""
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host "  Change Order to Table 4 (Zeryehun)  " -ForegroundColor Cyan
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host ""

# JavaScript to inject into browser
$script = @"
(function() {
    try {
        // Get orders from localStorage
        const orders = JSON.parse(localStorage.getItem('restaurant-orders') || '[]');
        const readyOrders = orders.filter(o => o.status === 'ready');
        
        if (readyOrders.length === 0) {
            console.log('%c❌ NO READY ORDERS', 'color: red; font-size: 16px; font-weight: bold;');
            console.log('Go to Kitchen page and mark an order as Ready first!');
            return;
        }
        
        const order = readyOrders[0];
        const oldTable = order.tableNumber;
        const newTable = 'Table 4';
        
        order.tableNumber = newTable;
        localStorage.setItem('restaurant-orders', JSON.stringify(orders));
        
        console.log('%c✅ SUCCESS!', 'color: green; font-size: 20px; font-weight: bold;');
        console.log('%cOrder ' + order.orderNumber + ' changed:', 'font-size: 14px; font-weight: bold;');
        console.log('  From: ' + oldTable);
        console.log('  To:   ' + newTable);
        console.log('');
        console.log('%cNEXT STEPS:', 'color: blue; font-size: 14px; font-weight: bold;');
        console.log('1. Login as Zeryehun (the other waiter)');
        console.log('2. Go to Waiter Dashboard');
        console.log('3. Press F5 to refresh');
        console.log('4. Green banner should appear! 🟢');
        console.log('');
        console.log('Reloading page in 2 seconds...');
        
        setTimeout(() => location.reload(), 2000);
    } catch (error) {
        console.error('❌ Error:', error);
    }
})();
"@

Write-Host "📋 Instructions:" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. Open your browser and go to: http://localhost:5173" -ForegroundColor White
Write-Host "2. Press F12 to open Developer Console" -ForegroundColor White
Write-Host "3. Copy the script below and paste it in the Console tab" -ForegroundColor White
Write-Host "4. Press Enter" -ForegroundColor White
Write-Host ""
Write-Host "============= COPY THIS SCRIPT =============" -ForegroundColor Green
Write-Host ""
Write-Host $script -ForegroundColor Cyan
Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host ""

# Also save to clipboard if possible
try {
    Set-Clipboard -Value $script
    Write-Host "✅ Script copied to clipboard!" -ForegroundColor Green
    Write-Host "   Just paste (Ctrl+V) in browser console and press Enter!" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Could not copy to clipboard automatically" -ForegroundColor Yellow
    Write-Host "   Please copy the script above manually" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "WHAT THIS DOES:" -ForegroundColor Magenta
Write-Host "• Changes first ready order to Table 4" -ForegroundColor White
Write-Host "• Table 4 is assigned to Zeryehun" -ForegroundColor White
Write-Host "• Zeryehun will see the green banner" -ForegroundColor White
Write-Host "• Milion will NOT see it (not his table)" -ForegroundColor White
Write-Host ""
Write-Host "Press any key to close..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
