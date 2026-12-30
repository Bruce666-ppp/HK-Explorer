@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 24 or newer first.
  pause
  exit /b 1
)
if not exist dist\index.html (
  echo Missing dist folder. Build the source with npm ci and npm run build first.
  pause
  exit /b 1
)
node.exe scripts\serve.mjs --open
if errorlevel 1 pause
