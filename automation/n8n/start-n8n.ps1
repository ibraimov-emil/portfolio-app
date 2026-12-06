param(
  [switch]$SkipEnvFile
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
# .env — основной конфиг; n8n.env поддержан для старых установок.
$envFiles = @(
  (Join-Path $root "n8n.env"),
  (Join-Path $root ".env")
)

function Import-EnvFile {
  param([string]$Path)

  foreach ($rawLine in Get-Content -LiteralPath $Path -Encoding utf8) {
    $line = $rawLine.Trim()
    if (-not $line -or $line.StartsWith("#")) { continue }

    $separator = $line.IndexOf("=")
    if ($separator -lt 1) { continue }

    $key = $line.Substring(0, $separator).Trim()
    $value = $line.Substring($separator + 1).Trim()

    if (
      ($value.StartsWith('"') -and $value.EndsWith('"')) -or
      ($value.StartsWith("'") -and $value.EndsWith("'"))
    ) {
      $value = $value.Substring(1, $value.Length - 2)
    }

    [Environment]::SetEnvironmentVariable($key, $value, "Process")
  }
}

if (-not $SkipEnvFile) {
  $loaded = $false
  foreach ($envFile in $envFiles) {
    if (Test-Path -LiteralPath $envFile) {
      Import-EnvFile -Path $envFile
      $loaded = $true
    }
  }

  if (-not $loaded) {
    Write-Warning ".env не найден. Скопируйте env.example в .env и заполните значения."
  }
}

if (-not $env:N8N_BLOCK_ENV_ACCESS_IN_NODE) {
  $env:N8N_BLOCK_ENV_ACCESS_IN_NODE = "false"
}

. (Join-Path $root "n8n-runtime.ps1")

$port = if ($env:N8N_PORT) { $env:N8N_PORT } else { "5678" }
$runtime = Resolve-N8nRuntime
if (-not $runtime) {
  throw "n8n не найден. Установите n8n v2 (Node 24): см. automation/n8n/README.md"
}

if ($runtime.Kind -eq "v2") {
  Write-Host "n8n v2: $($runtime.Command)"
  Write-Host "Node:   $($runtime.NodeVersion)"
} else {
  Write-Host "n8n v1: $($runtime.Command)"
  Write-Warning "Используется n8n v1. Поддержка v1 закончится 31.01.2027 — обновитесь до v2."
}

Write-Host "UI:     http://localhost:$port"
Write-Host ""

& $runtime.Command start
exit $LASTEXITCODE
