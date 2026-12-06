$ErrorActionPreference = "Stop"

$port = if ($env:N8N_PORT) { $env:N8N_PORT } else { "5678" }
$connections = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue

if (-not $connections) {
  Write-Host "n8n не запущен на порту $port."
  exit 0
}

$stopped = $false
foreach ($connection in $connections) {
  $process = Get-Process -Id $connection.OwningProcess -ErrorAction SilentlyContinue
  if ($process -and $process.ProcessName -eq "node") {
    Stop-Process -Id $process.Id -Force
    Write-Host "Остановлен n8n (PID $($process.Id))."
    $stopped = $true
  }
}

if (-not $stopped) {
  throw "На порту $port слушает не node.exe — остановите процесс вручную."
}
