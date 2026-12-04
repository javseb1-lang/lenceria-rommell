@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  python abrir_panel.py
) else (
  py -3 abrir_panel.py
)
pause
