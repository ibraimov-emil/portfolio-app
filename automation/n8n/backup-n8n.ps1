# Делает резервную копию данных n8n перед обновлением или миграцией.
# Копирует %USERPROFILE%\.n8n в automation/n8n/backups с меткой времени.

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$source = Join-Path $env:USERPROFILE ".n8n"

if (-not (Test-Path -LiteralPath $source)) {
  throw "Не найдена папка n8n: $source"
}

# Если n8n запущен, SQLite может писать в WAL. Предупредим, но копию сделаем.
$port = if ($env:N8N_PORT) { $env:N8N_PORT } else { "5678" }
$listening = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
if ($listening) {
  Write-Warning "n8n слушает порт $port. Для консистентной копии лучше остановить его: .\stop-n8n.cmd"
}

$backups = Join-Path $root "backups"
New-Item -ItemType Directory -Force -Path $backups | Out-Null

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$target = Join-Path $backups "n8n-$stamp"
New-Item -ItemType Directory -Force -Path $target | Out-Null

# Копируем всё, кроме логов: база, WAL/SHM, config, ssh, nodes, binaryData.
$exclude = @("*.log")
Get-ChildItem -LiteralPath $source -Force |
  Where-Object { $_.Name -notlike "*.log" } |
  ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination $target -Recurse -Force
  }

$size = (Get-ChildItem -LiteralPath $target -Recurse -File | Measure-Object -Property Length -Sum).Sum
Write-Host "Бэкап готов: $target"
Write-Host ("Размер: {0:N1} МБ" -f ($size / 1MB))
Write-Host ""
Write-Host "Откат: остановите n8n, удалите %USERPROFILE%\.n8n и распакуйте туда этот бэкап."
