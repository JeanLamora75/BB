@echo off
setlocal
cd /d "%~dp0"
title BB Portrait Lab
where node >nul 2>&1 || goto :missing
node -e "if(Number(process.versions.node.split('.')[0])<22)process.exit(1)" || goto :missing
node scripts/bb-portrait-portable.mjs
if errorlevel 1 goto :failed
exit /b 0
:missing
echo [BB] Node.js 22 ou superieur est requis, comme pour le laboratoire de match.
:failed
pause
exit /b 1
