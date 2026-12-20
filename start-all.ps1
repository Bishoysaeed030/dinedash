$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$apps = @(
  @{ Name='Gateway'; Path='api-gateway'; Command='npm run dev' },
  @{ Name='Auth'; Path='auth-service'; Command='npm run start:dev' },
  @{ Name='Restaurant'; Path='services/restaurant-service'; Command='npm run start:dev' },
  @{ Name='Menu'; Path='services/menu-service'; Command='npm run start:dev' },
  @{ Name='Cart'; Path='services/cart-service'; Command='npm run start:dev' },
  @{ Name='Order'; Path='services/order-service'; Command='npm run start:dev' },
  @{ Name='Reservation'; Path='services/reservation-service'; Command='npm run start:dev' },
  @{ Name='Table'; Path='services/table-service'; Command='npm run start:dev' },
  @{ Name='Delivery'; Path='services/delivery-service'; Command='npm run start:dev' },
  @{ Name='Driver'; Path='services/driver-service'; Command='npm run start:dev' },
  @{ Name='Review'; Path='services/review-service'; Command='npm run start:dev' },
  @{ Name='Promotion'; Path='services/promotion-service'; Command='npm run start:dev' },
  @{ Name='Frontend'; Path='frontend'; Command='npm run dev' }
)
foreach ($app in $apps) {
  $dir = Join-Path $root $app.Path
  Start-Process powershell -ArgumentList '-NoExit','-Command',("Set-Location '{0}'; {1}" -f $dir,$app.Command)
}
