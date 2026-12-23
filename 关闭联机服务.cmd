@echo off
chcp 65001 >nul
pushd "%~dp0"
node.exe launch.mjs --stop
popd

