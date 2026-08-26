$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Green
Write-Host "      Starting 3-2-1 OS Full Stack      " -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green

# Start Backend in a dedicated window
Write-Host "1. Launching Backend Server (FastAPI on Port 8000)..." -ForegroundColor Yellow
Start-Process powershell.exe -ArgumentList "-NoExit -ExecutionPolicy Bypass -File `"$PSScriptRoot\start_backend.ps1`"" -WindowStyle Normal

# Wait for backend to spin up
Write-Host "Waiting 3 seconds for backend services to initialize..." -ForegroundColor DarkGray
Start-Sleep -Seconds 3

# Start Frontend in a dedicated window
Write-Host "2. Launching Frontend Server (Vite on Port 5173)..." -ForegroundColor Yellow
Start-Process powershell.exe -ArgumentList "-NoExit -ExecutionPolicy Bypass -File `"$PSScriptRoot\start_frontend.ps1`"" -WindowStyle Normal

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host " 3-2-1 OS is now active and running!   " -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host "• Frontend UI: http://localhost:5173" -ForegroundColor Cyan
Write-Host "• Backend API: http://127.0.0.1:8000" -ForegroundColor Cyan
Write-Host "• API Docs:    http://127.0.0.1:8000/docs" -ForegroundColor Cyan
