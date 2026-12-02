@echo off
setlocal
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22 or later from https://nodejs.org/ then run this file again.
  pause
  exit /b 1
)
node.exe "%~dp0setup.mjs" %*
if errorlevel 1 goto failed
set "CHAPTERLAB_AI_DIR=%~dp0runtime"
if not "%~1"=="" set "CHAPTERLAB_AI_DIR=%~f1"
if not exist "%CHAPTERLAB_AI_DIR%\llama\llama-server.exe" (
  powershell.exe -NoProfile -Command "Expand-Archive -LiteralPath (Join-Path $env:CHAPTERLAB_AI_DIR 'llama-b12758-bin-win-cpu-x64.zip') -DestinationPath (Join-Path $env:CHAPTERLAB_AI_DIR 'llama') -Force"
  if errorlevel 1 goto failed
)
node.exe "%~dp0start.mjs" "%CHAPTERLAB_AI_DIR%"
if not errorlevel 1 exit /b 0
:failed
echo Local AI could not start. Read the error above, then try again.
pause
exit /b 1
