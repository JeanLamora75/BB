@echo off
setlocal
cd /d "%~dp0"
title BB - Application
where node >nul 2>&1 || goto :failed
node -e "if(Number(process.versions.node.split('.')[0])<22)process.exit(1)" || goto :failed
node scripts/bb-app-server.mjs --open
if errorlevel 1 goto :failed
exit /b 0
:failed
echo [BB] Verifier Node.js 22 ou superieur et les fichiers APP02.
pause
exit /b 1
