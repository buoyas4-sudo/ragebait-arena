@echo off
rem Ragebait Arena launcher: starts a tiny local web server and opens the game.
cd /d "%~dp0"
set PORT=8765
where python >nul 2>nul
if not errorlevel 1 (
  start "Ragebait Arena server" /min python -m http.server %PORT% --bind 127.0.0.1
) else (
  where node >nul 2>nul
  if not errorlevel 1 (
    start "Ragebait Arena server" /min npx --yes http-server -a 127.0.0.1 -p %PORT% -c-1
  ) else (
    echo Python or Node is needed for the best version. Opening the game file directly instead...
    start "" "%~dp0index.html"
    exit /b
  )
)
timeout /t 2 /nobreak >nul
start "" http://127.0.0.1:%PORT%/
