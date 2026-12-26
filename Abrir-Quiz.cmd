@echo off
setlocal
cd /d "%~dp0"
title Clima - Quiz e aplicativo
set PORT=5186
node servidor.cjs --abrir
if errorlevel 1 pause
