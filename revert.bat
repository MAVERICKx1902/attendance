@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0SCRIPTS\revert_savepoint.ps1"
exit /b %ERRORLEVEL%
