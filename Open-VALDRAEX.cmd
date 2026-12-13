@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Install Node.js 22 or newer to open VALDRAEX.
 pause
 exit /b 1
)
node serve.mjs --open
pause
