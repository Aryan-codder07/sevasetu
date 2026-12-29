@echo off
title SevaSetu Launcher
echo Starting SevaSetu Backend (port 5000) and Frontend (port 5173)...
start "SevaSetu Backend" cmd /k "cd /d D:\sevasetu && npm run dev:server"
start "SevaSetu Frontend" cmd /k "cd /d D:\sevasetu && npm run dev:client"
timeout /t 4 /nobreak >nul
start http://localhost:5173
echo Done! SevaSetu is opening in your browser.
