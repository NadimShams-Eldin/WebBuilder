@echo off
chcp 65001 >nul
cd /d "%~dp0\.."

where node >nul 2>&1
if errorlevel 1 (
  echo Node.js is not installed.
  echo Download LTS from https://nodejs.org then run this file again.
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo npm install failed.
    pause
    exit /b 1
  )
)

echo Starting Qitma WebBuilder...
echo Open http://localhost:5173 in your browser.
call npm run dev -- --host
pause
