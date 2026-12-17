<#
.SYNOPSIS
    Installs the custom 'psrun://' Windows URL protocol handler for the current user.

.DESCRIPTION
    Registers HKCU:\Software\Classes\psrun so clicking psrun://<script-id> links
    in FocusHub invokes Run-AllowedScript.ps1 using PowerShell 7 (pwsh).
    No administrator privileges are required.
#>
[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$runnerPath = Join-Path $scriptDir 'Run-AllowedScript.ps1'

if (-not (Test-Path -LiteralPath $runnerPath)) {
    throw "Runner script not found at: $runnerPath"
}

$pwshCmd = (Get-Command pwsh -ErrorAction Stop).Source
$regBase = 'HKCU:\Software\Classes\psrun'
$shellOpenCmd = "$regBase\shell\open\command"

New-Item -Path $regBase -Force | Out-Null
Set-ItemProperty -Path $regBase -Name '(Default)' -Value 'URL:FocusHub PowerShell Runner'
Set-ItemProperty -Path $regBase -Name 'URL Protocol' -Value ''

New-Item -Path $shellOpenCmd -Force | Out-Null
$commandLine = "`"$pwshCmd`" -NoProfile -ExecutionPolicy Bypass -File `"$runnerPath`" `"%1`""
Set-ItemProperty -Path $shellOpenCmd -Name '(Default)' -Value $commandLine

Write-Host "✅ Registered psrun:// handler -> $runnerPath" -ForegroundColor Green
Write-Host "Edit scripts.json in $scriptDir to map script IDs to your local .ps1 files." -ForegroundColor Cyan
