@echo off
setlocal EnableExtensions
title Xuri Sudoku - Netlify Production Deploy

cd /d "%~dp0"
set "CHECK_ONLY=0"
set "NETLIFY_SITE_NAME=shu-sudoku-mickey8396"
if /I "%~1"=="--check" set "CHECK_ONLY=1"

echo.
echo ==================================================
echo   Xuri Sudoku - Netlify CLI Production Deploy
echo ==================================================
echo.

if not exist "package.json" (
  echo [ERROR] package.json was not found.
  echo Keep this file in the project root directory.
  goto :failed
)

where npm.cmd >nul 2>&1
if errorlevel 1 (
  echo [ERROR] npm was not found. Install Node.js 22.13 or newer.
  goto :failed
)

where netlify.cmd >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Netlify CLI was not found.
  echo Install it with: npm install -g netlify-cli
  goto :failed
)

echo [1/5] Checking Netlify authentication...
call netlify.cmd api getCurrentUser --data "{}" >nul 2>&1
if errorlevel 1 (
  echo       No active Netlify login was found.
  echo       Opening the browser for Netlify login...
  call netlify.cmd login --new
  if errorlevel 1 (
    echo [ERROR] Netlify login was not completed.
    goto :failed
  )

  call netlify.cmd api getCurrentUser --data "{}" >nul 2>&1
  if errorlevel 1 (
    echo [ERROR] Netlify login could not be verified.
    goto :failed
  )
)
echo       Netlify authentication is ready.

echo [2/5] Checking the linked Netlify site...
call netlify.cmd status >nul 2>&1
if errorlevel 1 (
  echo       This computer is not linked to the project yet.
  echo       Linking to %NETLIFY_SITE_NAME%...
  call netlify.cmd link --name "%NETLIFY_SITE_NAME%"
  if errorlevel 1 (
    echo [ERROR] Could not link to %NETLIFY_SITE_NAME%.
    echo Make sure the logged-in account owns this Netlify site.
    echo To switch accounts, run: netlify logout
    goto :failed
  )
)

call netlify.cmd status >nul 2>&1
if errorlevel 1 (
  echo [ERROR] The Netlify site link could not be verified.
  goto :failed
)
echo       Linked site is ready: %NETLIFY_SITE_NAME%

if "%CHECK_ONLY%"=="1" (
  echo.
  echo [OK] Deployment environment check passed.
  echo No build or deployment was performed.
  exit /b 0
)

if not exist "node_modules\" (
  echo.
  echo [3/5] Installing project dependencies...
  call npm.cmd ci --ignore-scripts --no-audit --no-fund
  if errorlevel 1 (
    echo [ERROR] Dependency installation failed.
    goto :failed
  )
) else (
  echo [3/5] Project dependencies are already installed.
)

echo.
echo [4/5] Building the static Netlify site...
call npm.cmd run build:netlify
if errorlevel 1 (
  echo [ERROR] Site build failed. Nothing was deployed.
  goto :failed
)

if not exist "out\index.html" (
  echo [ERROR] out\index.html was not generated. Deployment stopped.
  goto :failed
)
echo       Verified out\index.html.

echo.
echo [5/5] Deploying to Netlify Production...
call netlify.cmd deploy --prod --no-build --message "Deploy from netlify_deploy.bat"
if errorlevel 1 (
  echo [ERROR] Netlify deployment failed.
  goto :failed
)

echo.
echo ==================================================
echo   DEPLOYMENT COMPLETE
echo ==================================================
echo.
call netlify.cmd status
echo.
echo You can close this window.
pause >nul
exit /b 0

:failed
echo.
echo Deployment was not completed. The existing live site is unchanged.
echo.
if "%CHECK_ONLY%"=="1" exit /b 1
pause
exit /b 1
