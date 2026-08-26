$ErrorActionPreference = "Continue"
$frontendDir = Resolve-Path "$PSScriptRoot\..\frontend"
Set-Location -Path $frontendDir
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "     3-2-1 OS React/Vite Frontend       " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Directory: $frontendDir" -ForegroundColor DarkGray
Write-Host "Starting Vite Server at http://localhost:5173 ..." -ForegroundColor Green

npm run dev

