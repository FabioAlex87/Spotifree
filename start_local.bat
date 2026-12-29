@echo off
echo A iniciar Spotifree (apenas local em 127.0.0.1)...

start "Spotifree Backend" cmd /k "cd /d %~dp0backend && if not exist .venv (python -m venv .venv) && call .venv\Scripts\activate && pip install -q -r requirements.txt && python server.py"
start "Spotifree Frontend" cmd /k "cd /d %~dp0frontend && if not exist node_modules (yarn install) && yarn start"
