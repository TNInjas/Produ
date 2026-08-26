$ErrorActionPreference = "Stop"

# Configuration
$DB_NAME = "three_two_one_os"
$DB_USER = "root"
$DB_PASS = "password"
$BACKUP_DIR = "$PSScriptRoot\..\backups"
$MYSQL_DUMP = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqldump.exe"
$DATE_STR = Get-Date -Format "yyyyMMdd_HHmmss"
$BACKUP_FILE = "$BACKUP_DIR\${DB_NAME}_backup_${DATE_STR}.sql"
$RETENTION_DAYS = 14

Write-Host "========================================" -ForegroundColor Green
Write-Host "    3-2-1 OS Automated Backup Script    " -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green

# Create backups directory if it doesn't exist
if (-not (Test-Path -Path $BACKUP_DIR)) {
    New-Item -ItemType Directory -Path $BACKUP_DIR | Out-Null
    Write-Host "Created backup directory at $BACKUP_DIR" -ForegroundColor Cyan
}

# Perform Backup
Write-Host "Backing up database '$DB_NAME' to $BACKUP_FILE..." -ForegroundColor Yellow
$env:MYSQL_PWD = $DB_PASS
& $MYSQL_DUMP -u $DB_USER $DB_NAME > $BACKUP_FILE

if ($LASTEXITCODE -eq 0) {
    Write-Host "Backup completed successfully!" -ForegroundColor Green
} else {
    Write-Host "Backup failed!" -ForegroundColor Red
    exit 1
}

# Compress the backup file to save space (using built-in Compress-Archive)
$ZIP_FILE = "$BACKUP_FILE.zip"
Write-Host "Compressing backup to $ZIP_FILE..." -ForegroundColor Yellow
Compress-Archive -Path $BACKUP_FILE -DestinationPath $ZIP_FILE -Force
Remove-Item -Path $BACKUP_FILE -Force
Write-Host "Compression completed." -ForegroundColor Green

# Cleanup old backups (Rolling 14-day retention)
Write-Host "Cleaning up backups older than $RETENTION_DAYS days..." -ForegroundColor Yellow
$OLD_BACKUPS = Get-ChildItem -Path $BACKUP_DIR -Filter "*.zip" | Where-Object { $_.CreationTime -lt (Get-Date).AddDays(-$RETENTION_DAYS) }

foreach ($backup in $OLD_BACKUPS) {
    Write-Host "Deleting old backup: $($backup.Name)" -ForegroundColor DarkGray
    Remove-Item -Path $backup.FullName -Force
}

Write-Host "Backup process finished." -ForegroundColor Green
