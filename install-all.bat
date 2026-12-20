@echo off
setlocal
cd /d %~dp0
echo Installing DineDash dependencies...
echo Installing api-gateway...
cd /d "%~dp0api-gateway"
call npm install
if errorlevel 1 goto failed
echo Installing auth-service...
cd /d "%~dp0auth-service"
call npm install
if errorlevel 1 goto failed
echo Installing services/restaurant-service...
cd /d "%~dp0services/restaurant-service"
call npm install
if errorlevel 1 goto failed
echo Installing services/menu-service...
cd /d "%~dp0services/menu-service"
call npm install
if errorlevel 1 goto failed
echo Installing services/reservation-service...
cd /d "%~dp0services/reservation-service"
call npm install
if errorlevel 1 goto failed
echo Installing services/table-service...
cd /d "%~dp0services/table-service"
call npm install
if errorlevel 1 goto failed
echo Installing services/cart-service...
cd /d "%~dp0services/cart-service"
call npm install
if errorlevel 1 goto failed
echo Installing services/order-service...
cd /d "%~dp0services/order-service"
call npm install
if errorlevel 1 goto failed
echo Installing services/delivery-service...
cd /d "%~dp0services/delivery-service"
call npm install
if errorlevel 1 goto failed
echo Installing services/driver-service...
cd /d "%~dp0services/driver-service"
call npm install
if errorlevel 1 goto failed
echo Installing services/review-service...
cd /d "%~dp0services/review-service"
call npm install
if errorlevel 1 goto failed
echo Installing services/promotion-service...
cd /d "%~dp0services/promotion-service"
call npm install
if errorlevel 1 goto failed
echo Installing frontend...
cd /d "%~dp0frontend"
call npm install
if errorlevel 1 goto failed
echo All dependencies installed.
pause
exit /b 0
:failed
echo Installation failed. Check the last npm error above.
pause
exit /b 1
