# Shared n8n runtime resolver for Windows.
# Prefers a local n8n v2 install (Node 24) and falls back to global n8n v1.

function Find-Node24 {
  $candidates = @()

  if ($env:N8N_V2_NODE) {
    $candidates += $env:N8N_V2_NODE
  }

  $nvmRoot = Join-Path $env:APPDATA "nvm"
  if (Test-Path -LiteralPath $nvmRoot) {
    $candidates += Get-ChildItem -LiteralPath $nvmRoot -Directory -ErrorAction SilentlyContinue |
      Where-Object { $_.Name -match '^v24\.' } |
      Sort-Object { [version]($_.Name.TrimStart("v")) } -Descending |
      ForEach-Object { Join-Path $_.FullName "node.exe" }
  }

  foreach ($candidate in $candidates) {
    if (Test-Path -LiteralPath $candidate) { return $candidate }
  }

  return $null
}

function Resolve-N8nRuntime {
  $prefix = if ($env:N8N_V2_PREFIX) {
    $env:N8N_V2_PREFIX
  } else {
    Join-Path $env:LOCALAPPDATA "n8n-v2"
  }

  $bin = Join-Path $prefix "node_modules\.bin\n8n.cmd"
  if (Test-Path -LiteralPath $bin) {
    $node = Find-Node24
    if ($node) {
      $nodeDir = Split-Path -Parent $node
      $env:PATH = "$nodeDir;$env:PATH"
      $nodeVersion = & $node --version

      return [pscustomobject]@{
        Command = $bin
        Kind = "v2"
        Node = $node
        NodeVersion = $nodeVersion
      }
    }
  }

  $n8n = Get-Command n8n -ErrorAction SilentlyContinue
  if ($n8n) {
    return [pscustomobject]@{
      Command = $n8n.Source
      Kind = "v1"
      Node = $null
      NodeVersion = $null
    }
  }

  return $null
}
