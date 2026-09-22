# ============================================
# Change First Ready Order to Table 1
# This will make the order visible to Milion
# ============================================

Write-Host ""
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host "  Change Order to Table 1 (Milion)    " -ForegroundColor Cyan
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host ""

# JavaScript to inject into browser
$script = @"
(function() {
    try {
        const orders = JSON.parse(localStorage.getItem('restaurant-orders') || '[]');
        const readyOrders = orders.filter(o => o.status === 'ready');
        
        if (readyOrders.length === 0) {
            console.log('%c❌ NO READY ORDERS', 'color: red; font-size: 16px; font-weight: bold;');
            return;
        }
        
        const order = readyOrders[0];
        const oldTable = order.tableNumber;
        order.tableNumber = 'Table 1';
        
        localStorage.setItem('restaurant-orders', JSON.stringify(orders));
        
        console.log('%c✅ SUCCESS!', 'color: green; font-size: 20px; font-weight: bold;');
        console.log('Order ' + order.orderNumber + ': ' + oldTable + ' → Table 1');
        console.log('');
        console.log('MILION will see this order (Table 1, 2, 3 are his)');
        console.log('ZERYEHUN will NOT see it (Table 4, 5, 6 are his)');
        console.log('');
        console.log('Reloading...');
        
        setTimeout(() => location.reload(), 2000);
    } catch (error) {
        console.error('❌ Error:', error);
    }
})();
"@

Write-Host $script -ForegroundColor Cyan
Write-Host ""

try {
    Set-Clipboard -Value $script
    Write-Host "✅ Script copied to clipboard!" -ForegroundColor Green
    Write-Host "   Paste in browser console (F12) and press Enter" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Copy the script above manually" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Press any key to close..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
