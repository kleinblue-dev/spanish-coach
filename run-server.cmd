@echo off
cd /d "%~dp0"
node server.mjs >> server.log 2>> server.err.log
