@echo off
set GIT="C:\Program Files\Git\cmd\git.exe"
set REPO=c:\Users\elhma\OneDrive\Desktop\kiro\mecano-bot

%GIT% -C %REPO% add -A
%GIT% -C %REPO% commit -m "feat: role hors service auto a l'embauche"
%GIT% -C %REPO% push origin main
echo DONE mecano-bot
pause
