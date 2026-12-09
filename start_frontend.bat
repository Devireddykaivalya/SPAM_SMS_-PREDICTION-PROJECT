@echo off
title SMS SHIELD - Frontend Dashboard
cd /d "%~dp0frontend"

if not exist "node_modules" (
    echo [INFO] Installing frontend npm packages...
    call npm install
)

echo [INFO] Starting React + Vite dashboard on http://localhost:5173 ...
call npm run dev
pause
