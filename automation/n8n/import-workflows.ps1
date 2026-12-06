# Импортирует workflow из этой папки в локальную базу n8n.
# Если workflow с таким именем уже есть, он обновляется, а не дублируется.

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

. (Join-Path $root "n8n-runtime.ps1")

$runtime = Resolve-N8nRuntime
if (-not $runtime) {
  throw "n8n не найден. Установите n8n v2 (Node 24): см. automation/n8n/README.md"
}

function Get-WorkflowMap {
  $map = @{}
  & $runtime.Command list:workflow 2>$null | ForEach-Object {
    if ($_ -match '^\s*([A-Za-z0-9_-]+)\|(.+)$') {
      $map[$matches[2].Trim()] = $matches[1]
    }
  }
  return $map
}

$existing = Get-WorkflowMap

$files = @(
  "blog-draft.workflow.json",
  "blog-autopost.workflow.json"
)

$publishFailures = @()

foreach ($file in $files) {
  $path = Join-Path $root $file
  if (-not (Test-Path -LiteralPath $path)) {
    throw "Не найден файл: $path"
  }

  $workflow = Get-Content -Raw -LiteralPath $path -Encoding utf8 | ConvertFrom-Json
  $importPath = $path

  if ($existing.ContainsKey($workflow.name)) {
    $workflow | Add-Member -NotePropertyName id -NotePropertyValue $existing[$workflow.name] -Force
    $importPath = Join-Path $env:TEMP ("n8n-" + [guid]::NewGuid().ToString("N") + ".json")
    $json = $workflow | ConvertTo-Json -Depth 100
    [System.IO.File]::WriteAllText(
      $importPath,
      $json,
      (New-Object System.Text.UTF8Encoding($false))
    )
    Write-Host "Обновление $file ($($workflow.name)) ..."
  } else {
    Write-Host "Импорт $file ..."
  }

  try {
    & $runtime.Command import:workflow --input="$importPath"
    if ($LASTEXITCODE -ne 0) {
      throw "n8n import:workflow завершился с кодом $LASTEXITCODE"
    }
  } finally {
    if ($importPath -ne $path) {
      Remove-Item -LiteralPath $importPath -Force -ErrorAction SilentlyContinue
    }
  }

  # import:workflow по умолчанию деактивирует workflow. Публикуем его заново.
  $current = Get-WorkflowMap
  $id = $current[$workflow.name]
  if (-not $id) {
    throw "Не удалось найти импортированный workflow «$($workflow.name)» в n8n"
  }

  if ($runtime.Kind -eq "v2") {
    & $runtime.Command publish:workflow --id=$id
    if ($LASTEXITCODE -ne 0) {
      $publishFailures += $workflow.name
      Write-Warning "Не удалось опубликовать «$($workflow.name)» ($id). Если это первый запуск v2, запустите n8n один раз и повторите импорт."
    } else {
      Write-Host "Опубликован workflow $($workflow.name) ($id)."
    }
  } else {
    & $runtime.Command update:workflow --id=$id --active=true
    if ($LASTEXITCODE -ne 0) {
      $publishFailures += $workflow.name
      Write-Warning "Не удалось активировать «$($workflow.name)» ($id)."
    } else {
      Write-Host "Активирован workflow $($workflow.name) ($id)."
    }
  }
}

if ($publishFailures.Count -gt 0) {
  throw "Workflow импортированы, но не опубликованы: $($publishFailures -join ', '). Запустите n8n и повторите импорт."
}

Write-Host ""
Write-Host "Готово. Запустите start-n8n.cmd и откройте http://localhost:5678"
