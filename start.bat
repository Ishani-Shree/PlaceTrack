@echo off
title Placement Management System

echo Starting PHP backend on http://localhost:8000 ...
start "PHP Backend" cmd /k "C:\xampp\php\php.exe -S localhost:8000 -t ."

timeout /t 2 /nobreak >nul

echo Starting React frontend on http://localhost:5173 ...
start "React Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo Both servers starting...
echo   Backend  (API + PHP panels) : http://localhost:8000
echo   Frontend (React UI)         : http://localhost:5173
echo.
echo Opening app in browser...
timeout /t 3 /nobreak >nul
start http://localhost:5173
