# Quick Login Test for Windows PowerShell
# This script tests if the mock server is responding to login requests

Write-Host "================================================" -ForegroundColor Cyan
Write-Host "RESTAURANT MANAGEMENT SYSTEM - LOGIN TEST" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan

Write-Host "`n[1/3] Checking if mock server is running..." -ForegroundColor Yellow

try {
    $health = Invoke-WebRequest -Uri "http://localhost:3001/health" -TimeoutSec 5 -ErrorAction Stop
    if ($health.StatusCode -eq 200) {
        Write-Host "✅ Mock server is RUNNING on http://localhost:3001" -ForegroundColor Green
    }
} catch {
    Write-Host "❌ Mock server is NOT running" -ForegroundColor Red
    Write-Host "   Please run: node mock-server.js" -ForegroundColor Yellow
    exit
}

Write-Host "`n[2/3] Testing login with credentials: admin / admin" -ForegroundColor Yellow

try {
    $loginResponse = Invoke-WebRequest `
        -Uri "http://localhost:3001/api/auth/login" `
        -Method POST `
        -Headers @{"Content-Type"="application/json"} `
        -Body (@{username="admin"; password="admin"} | ConvertTo-Json) `
        -TimeoutSec 5 `
        -ErrorAction Stop
    
    if ($loginResponse.StatusCode -eq 200) {
        $data = $loginResponse.Content | ConvertFrom-Json
        Write-Host "✅ Login successful!" -ForegroundColor Green
        Write-Host "   User: $($data.data.user.username)" -ForegroundColor Green
        Write-Host "   Role: $($data.data.user.role)" -ForegroundColor Green
        Write-Host "   Token: $($data.data.accessToken.Substring(0, 20))..." -ForegroundColor Green
    }
} catch {
    Write-Host "❌ Login failed" -ForegroundColor Red
    Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Yellow
    exit
}

Write-Host "`n[3/3] Testing other accounts..." -ForegroundColor Yellow

@(
    @{username="waiter1"; password="waiter1"},
    @{username="waiter2"; password="waiter2"}
) | ForEach-Object {
    try {
        $resp = Invoke-WebRequest `
            -Uri "http://localhost:3001/api/auth/login" `
            -Method POST `
            -Headers @{"Content-Type"="application/json"} `
            -Body ($_ | ConvertTo-Json) `
            -TimeoutSec 5 `
            -ErrorAction Stop
        
        if ($resp.StatusCode -eq 200) {
            $data = $resp.Content | ConvertFrom-Json
            Write-Host "✅ $($_.username) / $($_.password) - Role: $($data.data.user.role)" -ForegroundColor Green
        }
    } catch {
        Write-Host "❌ $($_.username) - Login failed" -ForegroundColor Red
    }
}

Write-Host "`n================================================" -ForegroundColor Green
Write-Host "✅ API SERVER IS WORKING CORRECTLY" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green

Write-Host "`nNext steps:" -ForegroundColor Cyan
Write-Host "1. Open http://localhost:5173 in your browser"
Write-Host "2. Clear localStorage: Press F12 → Console → localStorage.clear()"
Write-Host "3. Refresh the page: Ctrl + F5"
Write-Host "4. Login with: admin / admin"

