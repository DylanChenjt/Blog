@echo off
chcp 65001 >nul
echo ============================================================
echo   WorkBuddy Ripples - Chrome 主题（与 WB / 博客同配色）
echo ============================================================
echo.
echo 1. 即将打开 Chrome 扩展程序页与主题文件夹
echo 2. 请先在右上角打开「开发者模式」
echo 3. 点击「加载已解压的扩展程序」，选择这个文件夹
echo    或者把本文件夹整个拖进 chrome://extensions 页面
echo.
start "" "chrome://extensions"
start "" "%~dp0"
echo.
pause
