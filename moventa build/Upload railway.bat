@echo off
title Upload Moventa API ke Railway
echo ============================================
echo   MOVENTA OPERATION - UPLOAD KE RAILWAY
echo ============================================

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Node.js belum terinstall. Download di https://nodejs.org
  pause
  exit /b 1
)

if not exist "server.js" (
  echo [ERROR] File server.js tidak ditemukan di folder ini.
  pause
  exit /b 1
)

if not exist "railway.json" (
  echo [ERROR] File railway.json tidak ditemukan di folder ini.
  pause
  exit /b 1
)

echo [1/4] Memeriksa Railway CLI...
where railway >nul 2>nul
if %errorlevel% neq 0 (
  echo Railway CLI belum ada, menginstall otomatis...
  call npm install -g @railway/cli
  if %errorlevel% neq 0 (
    echo [ERROR] Gagal menginstall Railway CLI.
    pause
    exit /b 1
  )
)

echo [2/4] Login ke akun Railway Anda (browser akan terbuka)...
call railway login

echo [3/4] Menghubungkan / membuat project di Railway...
call railway init

echo [4/4] Meng-upload dan Deploy ke Railway...
call railway up

echo.
echo ============================================
echo   SELESAI! Cek URL domain Anda di dashboard
echo   Railway (Settings -^> Networking -^> Public Domain)
echo   lalu tempelkan URL tersebut di tombol
echo   "Sync GSheet" pada aplikasi Moventa!
echo ============================================
pause