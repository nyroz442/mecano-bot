@echo off
set GIT="C:\Program Files\Git\cmd\git.exe"
set REPO=c:\Users\elhma\OneDrive\Desktop\kiro\mecano-bot

%GIT% -C %REPO% add -A
%GIT% -C %REPO% commit -m "fix: filtre roles inexistants sur creation salon"
%GIT% -C %REPO% push origin main
echo DONE
pause
