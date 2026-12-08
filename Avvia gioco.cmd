@echo off
setlocal DisableDelayedExpansion
title Gli inquilini - Server locale
cd /d "%~dp0gli-inquilini" || goto errore
set "NODE=node.exe"
if exist "%~dp0runtime\node.exe" set "NODE=%~dp0runtime\node.exe"
"%NODE%" -v >nul 2>&1
if errorlevel 1 (
  echo Node.js non trovato. Installa Node.js oppure usa runtime\node.exe.
  goto errore
)
if not exist "node_modules\babylonjs\babylon.js" (
  echo Dipendenze mancanti. Esegui npm ci --omit=dev nella cartella gli-inquilini.
  goto errore
)
"%NODE%" server.js --open
if errorlevel 1 goto errore
exit /b 0

:errore
echo Impossibile avviare Gli inquilini.
pause
exit /b 1

