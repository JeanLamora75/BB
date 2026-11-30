@echo off
setlocal
cd /d "%~dp0"
title BB Simulation Lab
where node >nul 2>&1 || goto :missing
node -e "if(Number(process.versions.node.split('.')[0])<22)process.exit(1)" || goto :missing
echo [BB] Verification de la distribution precompilee
node scripts/bb-lab-check-build.mjs
if errorlevel 1 goto :incomplete
if /i "%~1"=="--check" exit /b 0
echo [BB] Demarrage sans installation ni compilation.
node scripts/bb-lab-server.mjs 3007 --open
if errorlevel 1 goto :failed
exit /b 0
:missing
echo [BB] Node.js 22 ou superieur doit etre disponible dans PATH.
goto :failed
:incomplete
echo [BB] Distribution absente ou obsolete. Recuperer la publication via GitHub Desktop.
:failed
if /i not "%~1"=="--check" pause
exit /b 1
