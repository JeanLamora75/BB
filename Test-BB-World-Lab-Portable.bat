@echo off
setlocal
cd /d "%~dp0"
title BB World Lab - Portable
where node >nul 2>nul || goto :missing
node -e "process.exit(Math.min(22,Number(process.versions.node.split('.')[0]))===22?0:1)" || goto :missing
if not exist "lab\world\assets\manifest.json" goto :incomplete
if not exist "dist\world\repository.js" goto :incomplete
if not exist "scripts\world\runtime\serve-pc.mjs" goto :incomplete
if /i "%~1"=="--check" exit /b 0
echo [BB] World Lab - fermer cette fenetre pour arreter le serveur.
node scripts/world/runtime/serve-pc.mjs 3008 --open
if errorlevel 1 goto :failed
exit /b 0
:missing
echo [BB] Node.js 22 ou superieur doit etre disponible dans PATH.
goto :failed
:incomplete
echo [BB] Distribution incomplete. Extraire tous les fichiers a la racine du dossier BB.
:failed
if /i not "%~1"=="--check" pause
exit /b 1
