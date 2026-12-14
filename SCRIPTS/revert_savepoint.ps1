$ErrorActionPreference = "Stop"

$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

$SaveDir = Join-Path $RepoRoot ".savepoints"
$DumpFile = Join-Path $SaveDir "db_pre_november.dump"
$PatchFile = Join-Path $SaveDir "git_working_diff.patch"
$HeadFile = Join-Path $SaveDir "git_head.txt"

$PgBin = "C:\Program Files\PostgreSQL\18\bin"
$PsqlExe = Join-Path $PgBin "psql.exe"
$PgRestoreExe = Join-Path $PgBin "pg_restore.exe"

if (-not (Test-Path $DumpFile)) {
    throw "Save point dump not found: $DumpFile"
}
if (-not (Test-Path $HeadFile)) {
    throw "Save point git HEAD file not found: $HeadFile"
}

$TargetCommit = (Get-Content $HeadFile -Raw).Trim()
$env:PGPASSWORD = if ($env:PGPASSWORD) { $env:PGPASSWORD } else { "12345" }
$PgHost = if ($env:PGHOST) { $env:PGHOST } else { "localhost" }
$PgPort = if ($env:PGPORT) { $env:PGPORT } else { "5432" }
$PgUser = if ($env:PGUSER) { $env:PGUSER } else { "postgres" }
$DbName = if ($env:PGDATABASE) { $env:PGDATABASE } else { "AUTOCRAT ENGINEERS" }

Write-Host "=======================================================" -ForegroundColor Cyan
Write-Host " REVERTING TO SAVE POINT ($TargetCommit)" -ForegroundColor Cyan
Write-Host "=======================================================" -ForegroundColor Cyan

Write-Host "[1/4] Terminating active connections and recreating '$DbName'..."
& $PsqlExe -h $PgHost -p $PgPort -U $PgUser -d postgres -v ON_ERROR_STOP=1 -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$DbName' AND pid <> pg_backend_pid();" | Out-Null
& $PsqlExe -h $PgHost -p $PgPort -U $PgUser -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS `"$DbName`";" | Out-Null
& $PsqlExe -h $PgHost -p $PgPort -U $PgUser -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE `"$DbName`";" | Out-Null

Write-Host "[2/4] Restoring PostgreSQL dump from $DumpFile..."
& $PgRestoreExe -h $PgHost -p $PgPort -U $PgUser -d $DbName --no-owner --no-privileges $DumpFile
if ($LASTEXITCODE -ne 0) {
    throw "pg_restore failed with exit code $LASTEXITCODE"
}

Write-Host "[3/4] Restoring Git tracked files and pre-update working diff..."
git reset --hard $TargetCommit
if ($LASTEXITCODE -ne 0) {
    throw "git reset failed"
}

git clean -fd -e ".savepoints/" -e "revert.bat" -e "SCRIPTS/revert_savepoint.ps1"

if ((Test-Path $PatchFile) -and ((Get-Item $PatchFile).Length -gt 0)) {
    git apply $PatchFile
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to re-apply saved working diff: $PatchFile"
    }
}

Write-Host "[4/4] Verifying restored database and repository state..."
& $PsqlExe -h $PgHost -p $PgPort -U $PgUser -d $DbName -c "SELECT COUNT(*) AS employees_count FROM employees; SELECT TO_CHAR(attendance_date, 'YYYY-MM') AS month, COUNT(*) AS logs, MIN(attendance_date), MAX(attendance_date) FROM attendance_logs WHERE TO_CHAR(attendance_date, 'YYYY-MM') >= '2026-10' GROUP BY 1 ORDER BY 1;"
git status -s

Write-Host "=======================================================" -ForegroundColor Green
Write-Host " REVERT COMPLETE - Restored to pre-November save point." -ForegroundColor Green
Write-Host "=======================================================" -ForegroundColor Green
