@echo off
setlocal
if not exist "%~dp0index.html" (
  echo Extract all files from the StayWatch ZIP, then run this launcher again.
  pause
  exit /b 1
)
start "" "%~dp0index.html"
if errorlevel 1 (
  echo Open index.html in Microsoft Edge or Chrome.
  pause
  exit /b 1
)
