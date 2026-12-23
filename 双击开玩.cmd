@echo off
chcp 65001 >nul
pushd "%~dp0"
where.exe node.exe >nul 2>nul
if errorlevel 1 (
  echo 房主电脑需要安装 Node.js 22 或更新版本。
  echo https://nodejs.org/
  pause
  exit /b 1
)
node.exe launch.mjs %*
if errorlevel 1 pause
popd

