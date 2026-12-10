@echo off
setlocal
pushd "%~dp0" || exit /b 1
where node.exe >nul 2>&1
if errorlevel 1 (
  echo BB-PG-001 : Node.js absent.
  popd
  exit /b 1
)
node.exe scripts\data-studio\launch.mjs %*
set "BB_EXIT=%ERRORLEVEL%"
popd
if not "%BB_EXIT%"=="0" pause
exit /b %BB_EXIT%
