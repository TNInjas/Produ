$ErrorActionPreference = "Continue"
$backendDir = Resolve-Path "$PSScriptRoot\..\backend"
Set-Location -Path $backendDir
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "     3-2-1 OS FastAPI Backend Server    " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Directory: $backendDir" -ForegroundColor DarkGray
Write-Host "Starting Uvicorn at http://127.0.0.1:8000 ..." -ForegroundColor Green

$uvicorn = "$backendDir\venv\Scripts\uvicorn.exe"
if (-not (Test-Path $uvicorn)) {
    Write-Host "Virtual environment not found at $uvicorn! Using system uvicorn..." -ForegroundColor Yellow
    uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
} else {
    & $uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
}

