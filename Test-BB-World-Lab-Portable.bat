@echo off
setlocal
cd /d "%~dp0"
title BB World Lab - Portable
where node >nul 2>nul || goto :missing
node -e "process.exit(Math.min(22,Number(process.versions.node.split('.')[0]))===22?0:1)" || goto :missing
if not exist "assets\world\cartography\manifests\legacy.json" goto :incomplete
if not exist "dist\world\repository.js" goto :incomplete
if not exist "dist\world\presentation\renderer.mjs" goto :incomplete
if not exist "scripts\world\runtime\serve-pc.mjs" goto :incomplete
if /i "%~1"=="--install-v3" goto :installv3
if /i "%~1"=="--check" exit /b 0
echo [BB] World Lab - fermer cette fenetre pour arreter le serveur.
node scripts/world/runtime/serve-pc.mjs 3008 --open
if errorlevel 1 goto :failed
exit /b 0
:installv3
if "%~2"=="" (
  echo [BB] Usage: Test-BB-World-Lab-Portable.bat --install-v3 chemin-du-paquet.zip
  exit /b 1
)
where python >nul 2>nul || (
  echo [BB] Python 3.11 ou superieur requis uniquement pour installation V3.
  exit /b 1
)
python scripts/world/v3/package/install_gen07_c05.py "%~2"
exit /b %errorlevel%
:missing
echo [BB] Node.js 22 ou superieur doit etre disponible dans PATH.
goto :failed
:incomplete
echo [BB] Distribution incomplete. Extraire tous les fichiers a la racine du dossier BB.
:failed
if /i not "%~1"=="--check" pause
exit /b 1
