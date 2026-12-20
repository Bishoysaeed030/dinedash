$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$paths = @(
  'api-gateway','.env.example',
  'auth-service','.env.example',
  'frontend','.env.example',
  'services/restaurant-service','.env.example',
  'services/menu-service','.env.example',
  'services/cart-service','.env.example',
  'services/order-service','.env.example',
  'services/reservation-service','.env.example',
  'services/table-service','.env.example',
  'services/delivery-service','.env.example',
  'services/driver-service','.env.example',
  'services/review-service','.env.example',
  'services/promotion-service','.env.example'
)
for ($i=0; $i -lt $paths.Count; $i+=2) {
  $dir = Join-Path $root $paths[$i]
  $source = Join-Path $dir $paths[$i+1]
  $target = Join-Path $dir '.env'
  if (!(Test-Path $target)) { Copy-Item $source $target; Write-Host "Created $target" }
  else { Write-Host "Kept existing $target" }
}
Write-Host 'Now set the same JWT_SECRET in all 10 services and auth-service.'
Write-Host 'Set SERVICE_API_KEY in auth-service, order-service and delivery-service.'
Write-Host 'Set WEBHOOK_SECRET in order-service, review-service and promotion-service.'
