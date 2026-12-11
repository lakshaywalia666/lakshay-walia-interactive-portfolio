$ErrorActionPreference = 'Stop'
$python = Join-Path $env:USERPROFILE '.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe'
if (!(Test-Path -LiteralPath $python)) { $python = (Get-Command python -ErrorAction Stop).Source }
Write-Host 'Project library at http://127.0.0.1:18400/ — press Ctrl+C to stop.'
& $python (Join-Path $PSScriptRoot 'preview.py')
