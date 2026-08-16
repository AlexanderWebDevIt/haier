@echo off
chcp 65001 >nul 2>&1
title Haier App - Dev Mode
cd /d "%~dp0"

where node >nul 2>nul || (echo ОШИБКА: Node.js не найден.&pause&exit /b 1)

start "Backend API" cmd /k "pushd %CD%\apps && npm run start:dev"

timeout /t 3 /nobreak >nul

start "Frontend Web" cmd /k "pushd %CD%\apps\web && npm run dev"

echo.
echo ============================================
echo   Backend:    http://localhost:3000
echo   Frontend:   http://localhost:5173
echo   Закройте окна для остановки
echo ============================================
echo.
pause
