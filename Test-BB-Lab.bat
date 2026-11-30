@echo off
setlocal
cd /d "%~dp0"
title BB Simulation Lab
where node >nul 2>&1 || goto :missing
node -e "if(Number(process.versions.node.split('.')[0])<22)process.exit(1)" || goto :missing
if /i "%~1"=="--check" (
  node scripts/bb-lab-check-build.mjs
  exit /b
)
node scripts/bb-lab-start.mjs
if errorlevel 1 goto :failed
exit /b 0
:missing
echo [BB] Node.js 22 ou superieur doit etre disponible dans PATH.
:failed
pause
exit /b 1
