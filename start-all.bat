@echo off
setlocal
cd /d %~dp0
echo Start MongoDB first: docker compose up -d
start "Gateway" cmd /k "cd /d ""%~dp0api-gateway"" && npm run dev"
start "Auth" cmd /k "cd /d ""%~dp0auth-service"" && npm run start:dev"
start "Restaurant" cmd /k "cd /d ""%~dp0services/restaurant-service"" && npm run start:dev"
start "Menu" cmd /k "cd /d ""%~dp0services/menu-service"" && npm run start:dev"
start "Cart" cmd /k "cd /d ""%~dp0services/cart-service"" && npm run start:dev"
start "Order" cmd /k "cd /d ""%~dp0services/order-service"" && npm run start:dev"
start "Reservation" cmd /k "cd /d ""%~dp0services/reservation-service"" && npm run start:dev"
start "Table" cmd /k "cd /d ""%~dp0services/table-service"" && npm run start:dev"
start "Delivery" cmd /k "cd /d ""%~dp0services/delivery-service"" && npm run start:dev"
start "Driver" cmd /k "cd /d ""%~dp0services/driver-service"" && npm run start:dev"
start "Review" cmd /k "cd /d ""%~dp0services/review-service"" && npm run start:dev"
start "Promotion" cmd /k "cd /d ""%~dp0services/promotion-service"" && npm run start:dev"
start "Frontend" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"
echo Started all DineDash apps in separate windows.
