@echo off
setlocal
cd /d "%~dp0"
title BB Simulation Lab
echo [BB] Verification des prerequis
where node >nul 2>&1 || goto :missing
where pnpm >nul 2>&1 || goto :missing
node -e "if(Number(process.versions.node.split('.')[0])<22)process.exit(1)" || goto :missing
call pnpm --version
if errorlevel 1 goto :failed
echo [BB] Installation des dependances verrouillees
call pnpm install --offline --frozen-lockfile
if errorlevel 1 (
 echo [BB] Cache pnpm incomplet : installation initiale avec connexion necessaire.
 call pnpm install --frozen-lockfile
 if errorlevel 1 goto :failed
)
echo [BB] Compilation et preparation hors ligne
call pnpm build
if errorlevel 1 goto :failed
echo [BB] Demarrage local. Fermer cette fenetre pour arreter le serveur.
node scripts/bb-lab-server.mjs 3007 --open
if errorlevel 1 goto :failed
exit /b 0
:missing
echo [BB] Node.js 22 ou superieur et pnpm doivent etre disponibles dans PATH.
echo [BB] Aucun droit administrateur ni IDE requis.
pause
exit /b 1
:failed
echo [BB] Le lancement a echoue. Consulter le message ci-dessus.
pause
exit /b 1
