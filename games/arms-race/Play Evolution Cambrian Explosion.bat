@echo off
REM Evolution: Cambrian Explosion - double-click launcher. Opens the game in its own full-screen window
REM (desktop/main.cjs) and closes this one. F11 or Alt+Enter: full screen on/off. Alt+F4: quit.
REM For the browser version, run "npm start" in this folder.

cd /d "%~dp0"

if not exist node_modules\electron\dist\electron.exe (
    where npm >nul 2>nul
    if errorlevel 1 (
        echo ERROR: Node.js/npm not found in PATH. Install Node 20+ from https://nodejs.org
        pause
        exit /b 1
    )
    echo First run: installing dependencies...
    call npm install
    if not exist node_modules\electron\dist\electron.exe call node node_modules\electron\install.js
    if not exist node_modules\electron\dist\electron.exe (
        echo Install failed. See output above.
        pause
        exit /b 1
    )
)

start "" "%~dp0node_modules\electron\dist\electron.exe" "%~dp0."
