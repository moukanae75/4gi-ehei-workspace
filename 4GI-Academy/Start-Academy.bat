@echo off
title 4GI-Academy - EHEIM 4GI Groupe F
cd /d "%~dp0"
echo ==================================================
echo   4GI-Academy - Plateforme d'Etude 4eme Annee GI
echo   Demarrage du serveur sur http://127.0.0.1:8420
echo ==================================================
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://0.0.0.0:8420"
python -m uvicorn server:app --host 0.0.0.0 --port 8420
pause
