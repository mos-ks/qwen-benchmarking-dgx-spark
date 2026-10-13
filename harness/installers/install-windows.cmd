@echo off
setlocal
rem One-click installer for the Spark's local coder on Windows. The server must be reachable.
rem Downloads the kit bundle with curl.exe, unpacks it with tar.exe (both part of Windows 10 and 11)
rem and runs its install.ps1 from disk, which installs Git, Node.js and uv with winget if missing.
set "KITTMP=%TEMP%\local-coder-kit-download"
if exist "%KITTMP%" rmdir /s /q "%KITTMP%"
mkdir "%KITTMP%"
echo Downloading the kit from the Spark...
curl.exe -fsS -o "%KITTMP%\local-coder-kit.zip" http://your-server/kit/local-coder-kit.zip
if errorlevel 1 (
  echo Could not reach the Spark. Is the server reachable?
  pause
  exit /b 1
)
tar.exe -xf "%KITTMP%\local-coder-kit.zip" -C "%KITTMP%"
if errorlevel 1 (
  echo Could not unpack the kit.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%KITTMP%\install.ps1"
rmdir /s /q "%KITTMP%"
echo.
pause
