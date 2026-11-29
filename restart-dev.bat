@echo off
chcp 65001 > nul
rem 개발 서버 재시작: 3000번 포트 서버 끄기 -> main 최신으로 받기 -> npm run dev
cd /d "%~dp0"

echo [1/3] 켜져 있는 개발 서버를 끕니다 (포트 3000)
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":3000 " ^| findstr "LISTENING"') do (
  taskkill /PID %%p /T /F > nul 2>&1
)

echo [2/3] main 브랜치 최신 코드를 받습니다
git checkout main
git pull
if errorlevel 1 (
  echo.
  echo git pull 이 실패했어요. 수정 중인 파일이 있으면 정리한 뒤 다시 실행하세요.
  echo 지금 코드 그대로 서버를 켭니다.
)

rem package-lock.json 이 바뀌었을 수 있으니 패키지 맞추기
call npm install --no-audit --no-fund

echo [3/3] 개발 서버를 켭니다. 브라우저에서 http://localhost:3000 을 여세요. 끄려면 Ctrl+C
call npm run dev
pause
