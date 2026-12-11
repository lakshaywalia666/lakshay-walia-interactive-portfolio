$ErrorActionPreference = 'Stop'
$tokenFile = Join-Path $PSScriptRoot '../runtime/demo-workbench/state/stop.key'
if (Test-Path -LiteralPath $tokenFile) {
    $token = (Get-Content -LiteralPath $tokenFile -Raw).Trim()
    Invoke-WebRequest -Method Post -Uri 'http://127.0.0.1:18400/stop' -Headers @{'X-Demo-Stop' = $token} | Out-Null
    Write-Host 'The local preview is closing its applications.'
}