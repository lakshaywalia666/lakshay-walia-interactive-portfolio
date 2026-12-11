import { windowsProfile } from './policy.js';

export function deviceScript(policy, id) {
  const profile = windowsProfile(policy, id);
  const device = policy.devices.find((d) => d.id === id);
  const data = JSON.stringify({ serial: device.serial, ...profile });
  // Serial, UPN and hostnames have already passed strict character validation.
  return [
    '# Personal Network Shield | Managed Windows work profile',
    "$ErrorActionPreference = 'Stop'",
    "$profileData = @'",
    data,
    "'@ | ConvertFrom-Json",
    "if ((Get-CimInstance Win32_BIOS).SerialNumber.Trim() -ne $profileData.serial) { throw 'Device serial mismatch' }",
    "if ([System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value -ne 'S-1-5-18') { throw 'Intune SYSTEM context required' }",
    "if (-not [Environment]::Is64BitProcess) { throw '64-bit host required' }",
    "$edgeKey = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge'",
    'if (-not (Test-Path -LiteralPath $edgeKey)) { New-Item -Path $edgeKey -Force | Out-Null }',
    'foreach ($entry in $profileData.edgeMandatory.PSObject.Properties) {',
    '  if ($entry.Value -is [array]) {',
    '    $path = Join-Path $edgeKey $entry.Name',
    '    if (-not (Test-Path -LiteralPath $path)) { New-Item -Path $path -Force | Out-Null }',
    // Restrictive blocklist first. Rebuild only the two dedicated list policies.
    '    $old = Get-Item -LiteralPath $path',
    '    foreach ($name in $old.GetValueNames()) { Remove-ItemProperty -LiteralPath $path -Name $name }',
    '    for ($i = 0; $i -lt $entry.Value.Count; $i++) {',
    '      New-ItemProperty -LiteralPath $path -Name ([string]($i+1)) -Value $entry.Value[$i] -PropertyType String -Force | Out-Null',
    '    }',
    '  } elseif ($entry.Value -is [string]) {',
    '    New-ItemProperty -LiteralPath $edgeKey -Name $entry.Name -Value $entry.Value -PropertyType String -Force | Out-Null',
    '  } else {',
    '    New-ItemProperty -LiteralPath $edgeKey -Name $entry.Name -Value ([int]$entry.Value) -PropertyType DWord -Force | Out-Null',
    '  }',
    '}',
    "$instance = Get-CimInstance -Namespace 'root\\cimv2\\mdm\\dmmap' -ClassName MDM_AssignedAccess",
    '$instance.Configuration = [System.Net.WebUtility]::HtmlEncode($profileData.assignedAccessXml)',
    'Set-CimInstance -CimInstance $instance | Out-Null',
    "Write-Output 'Work profile configured. Verify the kiosk at the next employee sign-in.'",
    '',
  ].join('\r\n');
}

const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
