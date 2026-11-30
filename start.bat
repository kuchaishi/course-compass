@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "NODE_EXE=D:\tools\node-v22.23.5-win-x64\node.exe"
if not exist "%NODE_EXE%" set "NODE_EXE=node"
set "ENV_ARG="
if exist ".env.local" set "ENV_ARG=--env-file=.env.local"
echo Preparing local SQLite warehouse (auto-decompressing jd_text.db if needed)...
"%NODE_EXE%" _warehouse-prepare.mjs
echo Starting Local Firecrawl v2 Hybrid Search Daemon on http://127.0.0.1:3002 ...
start "CourseCompass-Firecrawl-3002" /min "%NODE_EXE%" %ENV_ARG% _firecrawl-local-serve.mjs --port 3002
echo Starting Course Compass v3.0 Server at http://127.0.0.1:8090/
echo Close this window or press Ctrl+C to stop.
"%NODE_EXE%" %ENV_ARG% _serve.mjs
pause
