# Start Redis Server for Windows
# This script starts Redis server in the background

$redisPath = Join-Path $PSScriptRoot "redis-windows\redis-server.exe"

if (Test-Path $redisPath) {
    Write-Host "Starting Redis server..." -ForegroundColor Green
    Start-Process -FilePath $redisPath -WindowStyle Hidden
    Start-Sleep -Seconds 2
    
    # Verify Redis is running
    $portOpen = Test-NetConnection -ComputerName localhost -Port 6379 -InformationLevel Quiet -WarningAction SilentlyContinue
    if ($portOpen) {
        Write-Host "✅ Redis server is running on port 6379" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Redis server may not have started properly" -ForegroundColor Yellow
    }
} else {
    Write-Host "❌ Redis server executable not found at: $redisPath" -ForegroundColor Red
    Write-Host "Please ensure Redis is downloaded and extracted in the redis-windows folder" -ForegroundColor Yellow
}

