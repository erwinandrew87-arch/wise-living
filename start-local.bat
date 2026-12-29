@echo off
cd /d "%~dp0"
echo Menjalankan Wise Living v2 secara lokal di http://localhost:3500 ...
node --no-warnings src/server.js
pause
