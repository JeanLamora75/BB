@echo off
setlocal
cd /d "%~dp0"
title BB World - Portable
set "BB_ROOT=%~dp0"
set "BB_V3_TARGET=assets\world\cartography\runtime\v3\qualified-c05"
set "BB_V3_ARCHIVE=%BB_ROOT%gen07-c05-raster-package.zip"
set "BB_V3_URL=https://github.com/JeanLamora75/BB/releases/download/bb-wm-gen06-gen07-evidence-20261215/gen07-c05-raster-package.zip"
if /i "%~1"=="--install-v3" goto :installv3
where node >nul 2>nul || goto :missing
node -e "process.exit(Math.min(22,Number(process.versions.node.split('.')[0]))===22?0:1)" || goto :missing
if not exist "assets\world\cartography\manifests\legacy.json" goto :incomplete
if not exist "dist\world\repository.js" goto :incomplete
if exist "src\world\presentation\renderer.mjs" (
  if not exist "scripts\world\runtime\build-presentation.mjs" goto :incomplete
  echo [BB] Actualisation des scripts de presentation World Map...
  node scripts/world/runtime/build-presentation.mjs || goto :failed
)
if not exist "dist\world\presentation\renderer.mjs" goto :incomplete
if not exist "dist\world\presentation\v3-tile-loader.mjs" goto :incomplete
if not exist "app\world\index.html" goto :incomplete
if not exist "scripts\world\runtime\serve-pc.mjs" goto :incomplete
if /i "%~1"=="--check" exit /b 0

if exist "%BB_V3_TARGET%\v3-experimental.json" goto :launch
if exist "%BB_V3_TARGET%" (
  echo [BB] Installation V3 incomplete : aucun ecrasement. Legacy reste disponible.
  goto :launch
)
if not exist "%BB_V3_ARCHIVE%" (
  call :v3help
  goto :launch
)
echo [BB] Installation locale du paquet V3 qualifie...
call :installlocal
if errorlevel 1 echo [BB] Installation V3 non effectuee. Legacy reste disponible.
:launch
echo [BB] World - fermer cette fenetre pour arreter le serveur.
set "BB_WORLD_MODE=--lab"
if /i "%~1"=="--atlas" set "BB_WORLD_MODE="
node scripts/world/runtime/serve-pc.mjs 3008 --open %BB_WORLD_MODE%
if errorlevel 1 goto :failed
exit /b 0

:installv3
if not "%~2"=="" set "BB_V3_ARCHIVE=%~2"
if not exist "%BB_V3_ARCHIVE%" (
  call :v3help
  exit /b 1
)
call :installlocal
exit /b %errorlevel%

:installlocal
if not exist "scripts\world\v3\package\install_gen07_c05.py" (
  echo [BB] Installateur V3 absent. Actualiser les fichiers du projet BB.
  exit /b 1
)
set "BB_V3_PYTHON=python"
if exist "%BB_ROOT%python\python.exe" set "BB_V3_PYTHON=%BB_ROOT%python\python.exe"
"%BB_V3_PYTHON%" -c "import sys; sys.exit(0 if sys.version_info >= (3,11) else 1)" >nul 2>nul
if errorlevel 1 (
  echo [BB] Python 3.11 ou superieur requis uniquement pour installation V3.
  exit /b 1
)
"%BB_V3_PYTHON%" scripts/world/v3/package/install_gen07_c05.py "%BB_V3_ARCHIVE%"
exit /b %errorlevel%

:v3help
echo [BB] Paquet local V3 absent. Legacy reste disponible.
echo [BB] Telecharger le paquet qualifie et le placer a la racine du dossier BB :
echo %BB_V3_URL%
echo [BB] Relancer ce lanceur pour installer V3, sans connexion au demarrage.
exit /b 0

:missing
echo [BB] Node.js 22 ou superieur doit etre disponible dans PATH.
goto :failed
:incomplete
echo [BB] Distribution incomplete. Extraire tous les fichiers a la racine du dossier BB.
:failed
if /i not "%~1"=="--check" pause
exit /b 1
