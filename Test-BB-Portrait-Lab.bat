@echo off
setlocal
cd /d "%~dp0"
title BB Portrait Lab
where py >nul 2>&1 || goto :missing
if not exist ".venv-portrait-lab\Scripts\python.exe" (
  py -3.12 -m venv .venv-portrait-lab || goto :failed
)
".venv-portrait-lab\Scripts\python.exe" -c "import PIL,jsonschema; assert PIL.__version__ == '11.3.0'" >nul 2>&1
if errorlevel 1 (
  ".venv-portrait-lab\Scripts\python.exe" -m pip install -r scripts/portraits/v2/requirements-contracts.txt || goto :failed
)
".venv-portrait-lab\Scripts\python.exe" -m scripts.portraits.v2.portrait_lab --open
if errorlevel 1 goto :failed
exit /b 0
:missing
echo [BB] Installer Python 3.12 pour Windows avec le lanceur py.
:failed
pause
exit /b 1
