@echo off
setlocal
set "WRANGLER_SEND_METRICS=false"
pushd "%~dp0"
node.exe "%~dp0setup-cloud-ai.mjs" %*
if errorlevel 1 goto failed
popd
pause
exit /b 0
:failed
echo Cloud AI setup did not finish. Read the error above.
popd
pause
exit /b 1
