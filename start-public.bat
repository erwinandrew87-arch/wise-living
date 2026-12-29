@echo off
cd /d "%~dp0"
echo Menjalankan Wise Living v2 (Lokal + Akses Publik Uji Coba)...
node --no-warnings scripts/public-preview.mjs
pause
