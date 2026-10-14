@echo off
start "" "%SystemRoot%\System32\wscript.exe" //B //NoLogo "%~dp0scripts\start-local-preview.vbs"
echo The local preview is starting at http://127.0.0.1:3001/farm/coffee
