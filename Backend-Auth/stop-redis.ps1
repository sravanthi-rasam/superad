# Stop Redis Server for Windows
# This script stops the Redis server process

$processes = Get-Process -Name "redis-server" -ErrorAction SilentlyContinue

if ($processes) {
    Write-Host "Stopping Redis server..." -ForegroundColor Yellow
    $processes | Stop-Process -Force
    Write-Host "✅ Redis server stopped" -ForegroundColor Green
} else {
    Write-Host "Redis server is not running" -ForegroundColor Gray
}

