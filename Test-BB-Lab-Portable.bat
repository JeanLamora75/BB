@echo off
setlocal
cd /d "%~dp0"
title BB Simulation Lab - Portable
where node >nul 2>&1 || goto :missing
node -e "if(Number(process.versions.node.split('.')[0])<22)process.exit(1)" || goto :missing
if not exist "dist\index.js" goto :incomplete
if not exist "lab\offline-assets.js" goto :incomplete
if not exist "scripts\bb-lab-server.mjs" goto :incomplete
if exist "src\index.ts" (
  node scripts/bb-lab-check-build.mjs || goto :failed
)
if /i "%~1"=="--check" exit /b 0
echo [BB] Distribution precompilee - aucune installation necessaire.
echo [BB] Fermer cette fenetre pour arreter le serveur.
node scripts/bb-lab-server.mjs 3007 --open
if errorlevel 1 goto :failed
exit /b 0
:missing
echo [BB] Node.js 22 ou superieur doit etre disponible dans PATH.
goto :failed
:incomplete
echo [BB] Distribution incomplete. Recuperer integralement la distribution BB ou le clone chore/bb-clean.
:failed
if /i not "%~1"=="--check" pause
exit /b 1
