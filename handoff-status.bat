@echo off
setlocal
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0.ai\handoff.ps1" -Mode Status
exit /b %errorlevel%
