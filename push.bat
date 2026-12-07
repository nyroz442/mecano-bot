@echo off
set GIT="C:\Program Files\Git\cmd\git.exe"
set REPO=c:\Users\elhma\OneDrive\Desktop\kiro\mecano-bot

echo Suppression ancien historique git...
rmdir /s /q "%REPO%\.git"

echo node_modules/ > "%REPO%\.gitignore"
echo discloud/logs/ >> "%REPO%\.gitignore"
echo scripts/ >> "%REPO%\.gitignore"
echo .env >> "%REPO%\.gitignore"
echo .env.example >> "%REPO%\.gitignore"

%GIT% -C %REPO% init
%GIT% -C %REPO% config user.email "nyroz442@github.com"
%GIT% -C %REPO% config user.name "nyroz442"
%GIT% -C %REPO% add -A
%GIT% -C %REPO% commit -m "init: Bot Mecano"
%GIT% -C %REPO% branch -M main
%GIT% -C %REPO% remote add origin https://github.com/nyroz442/mecano-bot.git
%GIT% -C %REPO% push -f origin main
echo DONE
pause
