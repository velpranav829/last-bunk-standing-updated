@echo off
setlocal
cd /d "%~dp0"

set "PORTABLE_NODE=%~dp0tools\node-v24.24.0-win-x64"
if exist "%PORTABLE_NODE%\node.exe" set "PATH=%PORTABLE_NODE%;%PATH%"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. The portable copy is missing from the app folder.
  echo Re-download the complete app ZIP or install Node.js from https://nodejs.org.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo npm was not found. Reinstall Node.js from https://nodejs.org with the npm option enabled.
  pause
  exit /b 1
)

if not exist "node_modules\next" (
  echo Installing the game's required packages. This may take a few minutes.
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo Package installation failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)

echo Building the game for app mode...
call npm run build -- --webpack
if errorlevel 1 (
  echo Retrying the build once. If it fails again, read the error above.
  call npm run build -- --webpack
)
if errorlevel 1 (
  echo The build did not finish. Read the error above, then try again.
  pause
  exit /b 1
)

echo.
echo Starting Last Bunk Standing at http://localhost:3000
echo Keep this window open while playing. Press Ctrl+C here to stop the app.
start "" /min powershell -NoProfile -Command "Start-Sleep -Seconds 3; Start-Process 'http://localhost:3000'"
call npm run start -- --hostname 127.0.0.1
endlocal
