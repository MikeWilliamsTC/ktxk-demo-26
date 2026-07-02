@echo off
rem Local preview server for the KTXK site.
rem Clean URLs (/schedule, /shows, ...) require HTTP - opening the
rem .html files directly via file:// will not resolve paths correctly.
cd /d "%~dp0"
start "" http://localhost:8090/
python -m http.server 8090
