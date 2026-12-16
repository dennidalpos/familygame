@echo off
setlocal DisableDelayedExpansion
title FamilyGame - Server locale
cd /d "%~dp0app" || goto errore
set "NODE=node.exe"
if exist "%~dp0runtime\node.exe" set "NODE=%~dp0runtime\node.exe"
"%NODE%" -v >nul 2>&1
if errorlevel 1 (
  echo Node.js non trovato. Installa Node.js oppure usa runtime\node.exe.
  goto errore
)
if not exist "node_modules\babylonjs\babylon.js" (
  echo Dipendenze mancanti. Esegui npm ci --omit=dev nella cartella app.
  goto errore
)
"%NODE%" server.js --open
if errorlevel 1 goto errore
exit /b 0

:errore
echo Impossibile avviare FamilyGame.
pause
exit /b 1

