@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Spanish Coach - server
echo [1/2] Start local Qwen 3-4B on 127.0.0.1:11435 if not running...
node scripts\\local-ai.mjs start
echo [2/2] Start Node server on 8090 (Ctrl+C to stop)...
node server.mjs
