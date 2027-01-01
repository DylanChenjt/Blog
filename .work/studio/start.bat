@echo off
chcp 65001 >nul
title Blog Studio
cd /d "%~dp0"
set "NODE=D:\软件\node.js\node.exe"
if not exist "%NODE%" set "NODE=node"
set "NODE_OPTIONS="
echo Starting Blog Studio...
start "" "http://127.0.0.1:4788"
"%NODE%" server.mjs
pause
