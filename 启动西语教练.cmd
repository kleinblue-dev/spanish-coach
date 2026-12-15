@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Spanish Coach - RUTA
node "%~dp0scripts\start-app.mjs" %*
if errorlevel 1 (
  echo.
  echo Startup failed. Install Node.js 18+ or run in this folder: node server.mjs
  pause
)
