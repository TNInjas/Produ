$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Green
Write-Host "     3-2-1 OS Environment Setup         " -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green

$BACKUP_SCRIPT = "$PSScriptRoot\backup_db.ps1"
$TASK_NAME_BACKUP = "3-2-1-OS-Daily-Backup"

# Setup Daily Backup Task via Windows Task Scheduler
Write-Host "Registering Daily Backup Task in Windows Task Scheduler..." -ForegroundColor Yellow
$ACTION = New-ScheduledTaskAction -Execute "PowerShell.exe" -Argument "-ExecutionPolicy Bypass -WindowStyle Hidden -File `"$BACKUP_SCRIPT`""
$TRIGGER = New-ScheduledTaskTrigger -Daily -At "2:00 AM"
$SETTINGS = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -RunOnlyIfNetworkAvailable

Register-ScheduledTask -Action $ACTION -Trigger $TRIGGER -Settings $SETTINGS -TaskName $TASK_NAME_BACKUP -Description "Daily database backup for 3-2-1 OS" -Force | Out-Null

Write-Host "Daily Backup Task Registered Successfully! (Runs daily at 2:00 AM)" -ForegroundColor Green

Write-Host ""
Write-Host "To run the application on system startup automatically, you can place a shortcut to 'start_app.ps1' in your Startup folder:" -ForegroundColor Cyan
Write-Host "Win + R -> shell:startup" -ForegroundColor Cyan

Write-Host "Environment setup complete!" -ForegroundColor Green
