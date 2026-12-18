@echo off
setlocal
cd /d "%~dp0"
title BB - Application
where node >nul 2>&1 || goto :failed
node -e "if(Number(process.versions.node.split('.')[0])<22)process.exit(1)" || goto :failed
node scripts/bb-app-server.mjs --open --manage-postgres --build-world
if errorlevel 1 goto :failed
exit /b 0
:failed
echo [BB] Consulter le diagnostic ci-dessus. Ne pas supprimer les fichiers PID manuellement.
pause
exit /b 1
